----------------------------- MODULE MarkUndo -----------------------------
(***************************************************************************)
(* The flp mark -> retry -> undo protocol, for ONE card and ONE typed track. *)
(*                                                                         *)
(* Server  : server/services/FlashcardMarkService.ts  applyMark / undoMark *)
(*           (row-locked transaction => each is one atomic step here),     *)
(*           server/contracts/mastery.ts  marksToWrite (acceleration),     *)
(*           server/contracts/cooldown.ts isMarkOnCooldown.                *)
(* Client  : src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts *)
(*           markCard (retries up to 3x on ANY error), runUndo,            *)
(*           serverUndoChainRef (next mark waits for the revert).          *)
(* Network : a request can be lost before the server sees it, or the       *)
(*           server can commit and the RESPONSE is lost (mobile drop,      *)
(*           502 during deploy, a post-commit throw in the route).         *)
(*                                                                         *)
(* Fix     : Idempotent = "replay" is what shipped (migration 224,         *)
(*           mark_requests); "none" and "naive" are kept as counterexample *)
(*           generators. How to run: docs/formal/README.md.                *)
(*                                                                         *)
(* Abstractions:                                                           *)
(*   - Cooldown: a correct mark rests the bar for the rest of the current  *)
(*     "epoch". Expire moves to the next epoch, only while the client is   *)
(*     idle (cooldowns are minutes; retries are seconds).                  *)
(*   - Every written correct mark gets a velocity row (over-approximates   *)
(*     "a band promotion happened").                                       *)
(*   - The learner swipes this card again only after the previous swipe    *)
(*     has settled (the ring brings the card back much later).            *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS
  Window,       \* MARK_WINDOW_SIZE (8 in prod; small here so eviction happens)
  MaxSwipes,    \* swipes the learner makes on this card
  MaxRetries,   \* markCard's retry budget (3 in prod)
  MaxEpochs,    \* how many times the cooldown may expire
  Idempotent    \* "none"   = today: a retry is a brand-new mark
                \* "naive"  = retry carries a request id; server returns the stored mark
                \* "replay" = retry carries a request id; server replays the ORIGINAL response

AccelStreak == 2   \* ACCELERATION_STREAK
AccelCount  == 2   \* ACCELERATED_MARK_COUNT

VARIABLES
  track,       \* server: Seq of [ts, ok, ep, rid]  (typedMarkHistory[markType])
  clock,       \* server: last issued mark timestamp
  epoch,       \* server: current cooldown epoch
  promos,      \* server: mark timestamps that have a velocity row
  net,         \* messages in flight (requests and responses)
  swipes,      \* client: one record per swipe
  errorShown,  \* client: an error banner was shown to the learner
  cache        \* server: request id -> first response ("replay" mode only)

vars == <<track, clock, epoch, promos, net, swipes, errorShown, cache>>

---------------------------------------------------------------------------
(* Sequence helpers *)
Last(s)      == s[Len(s)]
LastN(s, n)  == IF Len(s) <= n THEN s ELSE SubSeq(s, Len(s) - n + 1, Len(s))
FirstN(s, n) == IF Len(s) <= n THEN s ELSE SubSeq(s, 1, n)

---------------------------------------------------------------------------
(* Pure mirrors of the server contracts *)

\* isMarkOnCooldown: a correct mark in the current epoch rests the bar.
OnCooldown(t, ep) == \E i \in 1..Len(t) : t[i].ok /\ t[i].ep = ep

\* marksToWrite: 2 copies when a correct mark extends a 2-correct streak.
MarksToWrite(t, ok) ==
  IF ok /\ Len(t) >= AccelStreak
        /\ \A i \in (Len(t) - AccelStreak + 1)..Len(t) : t[i].ok
  THEN AccelCount ELSE 1

\* applyMark's history transform. Returns the new track, whether anything was
\* written, and the displaced (evicted) marks the client needs for undo.
ApplyMark(t, ok, ep, ts, rid) ==
  IF OnCooldown(t, ep)
  THEN [t |-> t, written |-> FALSE, displaced |-> << >>]
  ELSE LET n        == MarksToWrite(t, ok)
           m        == [ts |-> ts, ok |-> ok, ep |-> ep, rid |-> rid]
           appended == IF n = 1 THEN Append(t, m) ELSE Append(Append(t, m), m)
           overflow == IF Len(appended) > Window THEN Len(appended) - Window ELSE 0
       IN [t |-> LastN(appended, Window), written |-> TRUE,
           displaced |-> FirstN(t, overflow)]

\* undoMark's transform: strip every trailing mark of this review, then put
\* back what it displaced, oldest first, capped at the window.
RECURSIVE StripTrailing(_, _)
StripTrailing(t, ts) ==
  IF Len(t) > 0 /\ Last(t).ts = ts THEN StripTrailing(SubSeq(t, 1, Len(t) - 1), ts) ELSE t
UndoTrack(t, ts, displaced) == FirstN(displaced \o StripTrailing(t, ts), Window)

---------------------------------------------------------------------------
(* The specification of "correct": the server track should equal replaying *)
(* exactly the swipes the learner kept (did not undo), in order.           *)
Proj(t) == [i \in 1..Len(t) |-> [ok |-> t[i].ok, ep |-> t[i].ep]]

RECURSIVE Replay(_, _)
Replay(t, reviews) ==
  IF reviews = << >> THEN t
  ELSE Replay(ApplyMark(t, Head(reviews).ok, Head(reviews).ep, 0, 0).t, Tail(reviews))

Kept == LET keptIdx == SelectSeq([i \in 1..Len(swipes) |-> i], LAMBDA i : ~swipes[i].undone)
        IN [j \in 1..Len(keptIdx) |-> [ok |-> swipes[keptIdx[j]].ok, ep |-> swipes[keptIdx[j]].ep]]

---------------------------------------------------------------------------
Init ==
  /\ track = << >>
  /\ clock = 0
  /\ epoch = 0
  /\ promos = {}
  /\ net = {}
  /\ swipes = << >>
  /\ errorShown = FALSE
  /\ cache = [r \in {} |-> 0]

MsgsFor(s) == {m \in net : m.sw = s}

\* A swipe is settled when nothing about it is still pending.
Settled(s) ==
  /\ swipes[s].st \in {"written", "suppressed", "failed", "reverted", "undoFailed"}
  /\ ~(swipes[s].undone /\ swipes[s].st \in {"written", "suppressed", "failed"})

AllSettled == \A s \in 1..Len(swipes) : Settled(s)

SetSwipe(s, rec) == swipes' = [swipes EXCEPT ![s] = rec]

---------------------------------------------------------------------------
(* CLIENT *)

\* handleCardDismiss: swipe right (ok) or left; markCard fires in the background.
Swipe(ok) ==
  /\ Len(swipes) < MaxSwipes
  /\ AllSettled /\ net = {}
  /\ LET s == Len(swipes) + 1 IN
     /\ swipes' = Append(swipes, [ok |-> ok, ep |-> epoch, st |-> "sending", tries |-> 1,
                                  ts |-> 0, disp |-> << >>, undone |-> FALSE])
     /\ net' = net \cup {[type |-> "mark", sw |-> s, ok |-> ok, try |-> 1]}
  /\ UNCHANGED <<track, clock, epoch, promos, errorShown, cache>>

\* markCard's catch: a network error (request or response lost) -> retry, up
\* to MaxRetries, then give up and show "Failed to save progress".
Timeout(s) ==
  /\ swipes[s].st = "sending"
  /\ MsgsFor(s) = {}
  /\ IF swipes[s].tries <= MaxRetries
     THEN /\ SetSwipe(s, [swipes[s] EXCEPT !.tries = @ + 1])
          /\ net' = net \cup {[type |-> "mark", sw |-> s, ok |-> swipes[s].ok, try |-> swipes[s].tries + 1]}
          /\ UNCHANGED errorShown
     ELSE /\ SetSwipe(s, [swipes[s] EXCEPT !.st = "failed"])
          /\ errorShown' = TRUE
          /\ UNCHANGED net
  /\ UNCHANGED <<track, clock, epoch, promos, cache>>

RecvMarkResp(m) ==
  /\ m \in net /\ m.type = "markResp"
  /\ swipes[m.sw].st = "sending"
  /\ SetSwipe(m.sw, IF m.written
                    THEN [swipes[m.sw] EXCEPT !.st = "written", !.ts = m.ts, !.disp = m.disp]
                    ELSE [swipes[m.sw] EXCEPT !.st = "suppressed"])
  /\ net' = net \ {m}
  /\ UNCHANGED <<track, clock, epoch, promos, errorShown, cache>>

\* The undo button: only the newest swipe, once; allowed while its mark is in flight.
PressUndo ==
  /\ Len(swipes) > 0
  /\ LET s == Len(swipes) IN
     /\ ~swipes[s].undone
     /\ swipes[s].st \in {"sending", "written", "suppressed", "failed"}
     /\ SetSwipe(s, [swipes[s] EXCEPT !.undone = TRUE])
  /\ UNCHANGED <<track, clock, epoch, promos, net, errorShown, cache>>

\* runUndo: once markWritten resolves with a key, send the revert ...
SendUndo(s) ==
  /\ swipes[s].undone /\ swipes[s].st = "written"
  /\ SetSwipe(s, [swipes[s] EXCEPT !.st = "undoing"])
  /\ net' = net \cup {[type |-> "undo", sw |-> s, ts |-> swipes[s].ts, disp |-> swipes[s].disp]}
  /\ UNCHANGED <<track, clock, epoch, promos, errorShown, cache>>

\* ... or, when markWritten resolved null (suppressed / failed), undo is local only.
LocalUndo(s) ==
  /\ swipes[s].undone /\ swipes[s].st \in {"suppressed", "failed"}
  /\ SetSwipe(s, [swipes[s] EXCEPT !.st = "reverted"])
  /\ UNCHANGED <<track, clock, epoch, promos, net, errorShown, cache>>

RecvUndoResp(m) ==
  /\ m \in net /\ m.type = "undoResp"
  /\ SetSwipe(m.sw, [swipes[m.sw] EXCEPT !.st = IF m.ok THEN "reverted" ELSE "undoFailed"])
  /\ errorShown' = (errorShown \/ ~m.ok)
  /\ net' = net \ {m}
  /\ UNCHANGED <<track, clock, epoch, promos, cache>>

\* undoFlashcardMark is a POST without retry: a lost undo surfaces an error.
UndoLost(s) ==
  /\ swipes[s].st = "undoing" /\ MsgsFor(s) = {}
  /\ SetSwipe(s, [swipes[s] EXCEPT !.st = "undoFailed"])
  /\ errorShown' = TRUE
  /\ UNCHANGED <<track, clock, epoch, promos, net, cache>>

---------------------------------------------------------------------------
(* SERVER -- each handler is one row-locked transaction *)

\* POST /api/flashcards/mark. `lose` = committed but the response never arrives.
ServeMark(m, lose) ==
  /\ m \in net /\ m.type = "mark"
  /\ LET prior  == {i \in 1..Len(track) : track[i].rid = m.sw}
         naive  == Idempotent = "naive" /\ prior # {}
         replay == Idempotent = "replay" /\ m.sw \in DOMAIN cache
         dedup  == naive \/ replay
         r      == ApplyMark(track, m.ok, epoch, clock + 1, m.sw)
         fresh  == [type |-> "markResp", sw |-> m.sw, written |-> r.written,
                    ts |-> clock + 1, disp |-> r.displaced]
         resp   == IF replay THEN cache[m.sw]
                   ELSE IF naive
                   THEN [type |-> "markResp", sw |-> m.sw, written |-> TRUE,
                         ts |-> track[CHOOSE i \in prior : TRUE].ts, disp |-> << >>]
                   ELSE fresh
     IN /\ track'  = IF dedup THEN track ELSE r.t
        /\ clock'  = IF dedup THEN clock ELSE clock + 1
        /\ promos' = IF ~dedup /\ r.written /\ m.ok THEN promos \cup {clock + 1} ELSE promos
        /\ cache'  = IF Idempotent = "replay" /\ ~dedup
                     THEN [x \in DOMAIN cache \cup {m.sw} |-> IF x = m.sw THEN fresh ELSE cache[x]]
                     ELSE cache
        /\ net'    = (net \ {m}) \cup (IF lose THEN {} ELSE {resp})
  /\ UNCHANGED <<epoch, swipes, errorShown>>

\* POST /api/flashcards/undoLastMark
ServeUndo(m, lose) ==
  /\ m \in net /\ m.type = "undo"
  /\ LET match == Len(track) > 0 /\ Last(track).ts = m.ts
         resp  == [type |-> "undoResp", sw |-> m.sw, ok |-> match]
     IN /\ track'  = IF match THEN UndoTrack(track, m.ts, m.disp) ELSE track
        /\ promos' = IF match THEN promos \ {m.ts} ELSE promos
        /\ net'    = (net \ {m}) \cup (IF lose THEN {} ELSE {resp})
  /\ UNCHANGED <<clock, epoch, swipes, errorShown, cache>>

\* A request lost before the server saw it.
DropRequest(m) ==
  /\ m \in net /\ m.type \in {"mark", "undo"}
  /\ net' = net \ {m}
  /\ UNCHANGED <<track, clock, epoch, promos, swipes, errorShown, cache>>

\* Time passes beyond the cooldown window (only while the client is idle).
Expire ==
  /\ epoch < MaxEpochs /\ AllSettled /\ net = {}
  /\ epoch' = epoch + 1
  /\ UNCHANGED <<track, clock, promos, net, swipes, errorShown, cache>>

---------------------------------------------------------------------------
Next ==
  \/ \E ok \in BOOLEAN : Swipe(ok)
  \/ PressUndo
  \/ Expire
  \/ \E s \in 1..Len(swipes) : Timeout(s) \/ SendUndo(s) \/ LocalUndo(s) \/ UndoLost(s)
  \/ \E m \in net : RecvMarkResp(m) \/ RecvUndoResp(m) \/ DropRequest(m)
                    \/ \E lose \in BOOLEAN : ServeMark(m, lose) \/ ServeUndo(m, lose)

Spec == Init /\ [][Next]_vars

---------------------------------------------------------------------------
(* PROPERTIES *)

Quiescent == net = {} /\ AllSettled

\* If the learner was never shown an error, then once everything has settled
\* the server's history is exactly the history of the swipes they kept.
Faithful == (Quiescent /\ ~errorShown) => Proj(track) = Proj(Replay(<< >>, Kept))

\* No velocity row survives for a mark whose undo the server accepted.
NoPromoForRevertedMark ==
  \A s \in 1..Len(swipes) : (swipes[s].st = "reverted" /\ swipes[s].ts # 0) => swipes[s].ts \notin promos
=============================================================================
