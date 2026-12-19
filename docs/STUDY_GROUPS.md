# Study Groups

**Status: the circle, chat and reactions (§ 2–§ 4, § 5a, § 5b) are BUILT with fake members, for
feature testers only (§ 10). The room server, matching and socket (§ 5–§ 8) are DESIGN, not
built**, so learners see nothing yet, and nothing said or sent leaves the device.
No migration is planned (§ 8).

While a learner studies in the flp, the server seats them in a live **room** of up to 4. The
space between the study header and the card shows the other members around an ellipse, each as
a pawn facing the centre over a stack of 2 blank cards. A member's top card follows their real flips, drags and swipes, so
it feels like a room of people going through flashcards together.

Parent: [DECK_TOWER.md](./DECK_TOWER.md) (§ "Studying the tower").
Related: [FLP_CARD_GESTURES.md](./FLP_CARD_GESTURES.md) (the gestures being mirrored),
[IMPOSTER_GAME.md](./IMPOSTER_GAME.md) (the live-room socket this copies),
[ARENA_FEATURE.md](./ARENA_FEATURE.md) § 5.2 (the stored location).

| Term | Means |
|---|---|
| **room** | a live group of 1–4 learners, held in server memory; gone when the last one leaves |
| **member** | one learner in a room, whichever world they are studying |
| **seat** | a member's place on the ellipse, computed on each viewer's device |
| **area** | the fixed-height band above the card where the other members are drawn |

## 1. Decisions (owner, 2026-12-17)

| Topic | Decision |
|---|---|
| Room size | **4**, the viewer included (6 at first). Nobody sits beside the viewer: the two nearest seats were cut |
| Who shares a room | Everyone within a **20-mile radius of the room's computed centre**. Timezone and division are **ignored** |
| No stored location | Grouped by **estimated level** instead |
| Short rooms | No bots or placeholders. Members are spread **evenly** over the far side of the ellipse, and everyone is rearranged when someone joins or leaves |
| Card pose | Standing upright between their pawn and the centre, turned by **one rule, no exceptions** |
| Card look | **Thick** slabs (thinned a little after the first version), with a **pawn at each hand** that moves as if it is the one swiping. No name tags for now |
| Pawn pose | **Facing inward**, on trial: the pawn sits outside its cards, which stand between it and the centre. The first version stood it on the centre side, facing out |
| Card content | Blank for now |
| Swipes | Shown in their **real direction**. Names were chosen too, then dropped for now |
| Participation | **Always on**: no notice and no switch. An off switch comes later, **behind a paywall** |
| Worlds | Main, reading and writing share the same rooms |
| Guests | Included (labelled **Guest** wherever names are drawn) |
| Chat | Drag the cards **down** off the screen; a chat box slides up in their place, and is dragged down the same way. What they uncover is sky. No scrolling back through messages |
| Message area | **The middle of the members' circle**, cards up or away, **one message at a time**, in a speech bubble with a short stem pointing at the pawn who said it: "username: message". Announcements have no stem. Each name has its own random colour. A learner's every-25 milestone shows there too: "username has seen 25 cards today!" |
| Reactions | A plate button like the exit button, bottom-left, shown whenever there is a group. Hold, slide onto one of 10, let go; it rises from the sender's pawn on the others' screens |
| The corner | The hint pawn keeps it and **pushes the button right**; the pawn's text box **hides** the button |
| Height | **Hard-coded**. On a short screen the area runs up behind the header, which is accepted |

## 2. The area

Code it depends on: `FlashcardsLearnPage.tsx` → `CARD_SLOT_TOP_STRIP_PX`, `ContentArea`;
`styled.ts` → `cardSlotPadding`, `DraggableCardContainer`; `pageHeaderSizing.ts` →
`TOWER_STUDY_HEADER_BOTTOM_PX`; `FlashCardSection.tsx`.

- **Height:** `seatLayout.ts` → `STUDY_GROUP_AREA_HEIGHT_PX`, **144**, unconfirmed. The gap measured 154 px on a 393 px
  wide iPhone before the header row grew from 26 to 36 px, so 144 is what remains if the card
  did not move. Reading the layout code gives about 136. Confirm on a device.
- **Anchor:** the area's **bottom** edge sits 8 px above the card's top edge
  (`STUDY_GROUP_CARD_GAP_PX`) and it extends upward.
  Anchoring to the header instead would push it into the card on a short screen.
- **The card does not change size or position.** The Deck Tower's camera lands on it.
- **Layering:** above the tower scene, below the study header, below the front card (a dragged
  or flying card passes over the room). `StudyGroupArea` is a sibling of `ContentArea`, at
  `z-index: -1` inside the td study layer, so it stays under the header; the card, in
  `ContentArea`, passes over the header.
- **`pointer-events: none`.** The empty space above the card is part of the card's gesture
  surface (`useCardGestureSurface`), so presses must pass through.
- **Hidden** while the session is parked, the stack is covered, the icon editor is open or a
  game break is up.

## 3. The circle

Every viewer sits at the bottom of their own ellipse; their own card is the big one. The
others share the far arc, 120° to 240° measured from the viewer, spread evenly from end to end. The
places beside the viewer (60° and 300° of a six-seat table) stay empty.

| Others | Angles from the viewer |
|---|---|
| 1 | 180° (directly opposite) |
| 2 | 120°, 240° |
| 3 (full room) | 120°, 180°, 240° |

The room keeps one join order, and each viewer reads it starting after themselves. So in
a full room, if A sees B on one side, B sees A on the other.

Code: `src/features/studyGroups/seatLayout.ts` → `seatAngles`, `seatPose`;
`StudyGroupArea.tsx`; pinned by `__tests__/seatLayout.test.ts` (inside the area, no overlap, at
320–430 px wide).

**Projection.** A flat round table seen in perspective by a camera 4 radii from its centre, over
the viewer's shoulder (`floorPoint`). So the circle is an ellipse on screen, and nearer seats
are larger, lower and farther out. With `depth = 4 − r·cos θ` for a point `r` radii out:

| Quantity | Value in a 393 × 144 area |
|---|---|
| Scale | `3.5 / depth`: 1 at 60° (an empty place, it only sets the size), 0.78 at 120°, 0.7 straight across |
| x from the middle | `150 · √15 · r·sin θ / depth`, so 150 at the widest (less under 360 px wide) |
| Floor y from the top | linear in scale: 137 at scale 1, 52 at 0.7 |
| Card at scale 1 | 31 × 45 (the flp card's 295 : 426 shape), standing on the floor at `r = 1` |
| Pawn | feet on the floor at `r = 1.12` (`PAWN_RADIUS`), just outside the cards; about 57 × 24 px at scale 1 (`pawnSize.ts`) |
| Paint order | far to near; a pawn always under its own cards, since every member sits beyond theirs |

**Facing** (`cardYaw`). Cards stand square to the line from their pawn to the circle's centre: one
side faces the pawn, the other the centre. On the members' arc the camera sees the centre's side. One rule covers every seat: the direction to the pawn, with its
sideways part halved (`SIDEWAYS_FACING_SHARE`) so side seats still show their hands, plus the
seat's angle off the camera's axis. On the viewer's right (the left mirrors it):

| Seat | Yaw (positive turns the drawn side right) |
|---|---|
| 120° | −30°, toward the centre |
| 180° | 0° |

The cards and the pawns must use the same viewpoint. Turning the cards as seen from the viewer's
own seat instead turns a side member's cards off the line to their pawn.

**Rearranging.** On a join or leave, the remaining stacks slide along the ellipse (not in a
straight line) to their new angles, 400 ms (`REARRANGE_MS`). A newcomer fades in at their
final seat; a member who leaves is gone at once.
With reduced motion on, seats change without the slide.

**Cards** (`StudyGroupStack.tsx` → `CardSlab`). Real 3D slabs, 5 px thick
(`CARD_THICKNESS_PX`): a printed front and back with wall-coloured layers every 1.25 px between
them, in a CSS `preserve-3d` chain. A camera pitch of 18° (`CAMERA_PITCH_DEG`) shows a little of
the top edge. An opacity, filter or overflow anywhere in that chain flattens the slabs, so a
flown card fades one layer at a time (`cardFlight.ts` → `layerFade`). Colours are the Deck Tower's card stock (cream rim,
beige panel, `cardWall` sides) with **no outline**, that stock's standing exception
(`components/miniCardStock.ts`).

**Pawn** (`StudyGroupPawn.tsx`). The iso kit's ink figure (`deckTower/iso/pawnFigure.ts`) at
rest. It is the same from every side, so its **place** is what shows its facing: outside its
cards, looking inward over them. It must stay taller than the cards, or the member straight
across disappears behind theirs; the test pins two thirds of that head as visible. It leans and steps with a drag, straightens on release, and hops on a flip.

## 4. What is mirrored

Source: `useCardDrag.ts` → `useCardDrag`, `classifyRelease`; the writing world's
`useWritingFlashcard.tsx`.

| On the member's screen | On everyone else's |
|---|---|
| Flip | Their top card comes forward and turns over (`TOWER_CARD_FLIP_MS`); the pawn hops |
| Drag | Their top card follows, any direction and any distance, moved in the card's own plane; the pawn leans and bobs the same way, up to one card width |
| Chat opened | Their hand comes down (`LOWERED_HAND_PX`, 17 px at scale 1), showing their pawn's whole head; it comes back up when they return to the cards |
| Release, no swipe | It springs back |
| Swipe right (correct) | It flies off right and fades (`cardFlight.ts`); the second card becomes the top |
| Swipe left (incorrect) | It goes out left, then slides in behind the deck, as on the flp itself (FLP_CARD_GESTURES.md); the second card becomes the top |
| Undo | The last card returns to the top the way it left |
| Game break, eip, app in background | The stack rests |

- **Positions are sent as fractions of the sender's card width**, so a drag looks the same on
  every screen size.
- **Right means right on the card's face.** The side drawn always looks toward the viewer, so a right
  swipe always goes right on screen; nothing is mirrored.
- **Blank also on the wire.** No word, card id or world is sent.

**Performance.** The flp render is heavy, and `useCardDrag` keeps gesture samples in refs for
that reason.
- Sending reads those refs through an observer callback, never React state.
- Receiving (built) writes element styles directly: `StudyGroupStack` → `apply`. A gesture sets
  no React state. CSS transitions glide between drag samples, and the swiped card flies as a
  third element, so the next flip never waits for it.

## 5. Joining and leaving

- **Join when the session reaches `studying`** (`useTowerStudy.ts`), not on mount. Every
  world's session mounts parked as td lands, so joining on mount would put people in rooms
  who are only looking at the tower.
- **Leave on climb-out**, on socket close, or after the app has been in the background for a
  short grace period (draft 30 s, so a glance at a notification does not reshuffle the room).
- **A lost connection never interrupts studying.** The area empties and the client retries
  with backoff. No error is shown.
- **One seat per account.** A second device replaces the first.
- The socket authenticates once and is **not** reopened on a token refresh.

## 5a. Chat and the message area

**The drag.** `useCardsPullDown.ts` → `useCardsPullDown`, `judgePull`, `pullCompletes`; shared
presses in `useCardGestureSurface.ts` (`pull`, `cardsAway`). A steep downward drag anywhere the
card's own gesture works, flipped or not, slides the whole stack off the bottom
(FLP_CARD_GESTURES.md § "Pulling the cards down"), and the chat box slides up in its place. The
box is dismissed **the same way**: drag it down and the cards come back up. Tapping the More Info
pill (which reads **Back**, with a cards icon, meanwhile) does it too.

**Sky behind.** The Deck Tower's own deck stands right behind the cards and would show once they
leave. `FlpTowerHost.setDeckHidden` (`useTowerStudy.ts`, `deckTower/keptDeck.ts`) hides it from the
first moment of a pull until the cards are home. The study camera looks straight down, so the cards
cover the deck exactly and the switch is never seen.

While the cards are away (`FlashcardsLearnPage` → `chatOpen`):
- undo and Customize are disabled and the hint pawn steps off the screen;
- **minute points pause** (`setMinutePointsPaused`), as in the icon editor: chatting is not study;
- anything that aims at the card must read `cardFrameHomeRect` (tower camera, count card, hint
  bubble) or layout offsets (`useCardFrameBox`), since the slot is slid with a transform.

**The chat box** (`StudyGroupChat.tsx`) is the card's exact size, place and corner
(`useCardFrameBox`); only the keyboard shortens it, from the bottom. It is white, and Send is a gold half
keycap (`theme/halfKeycap.ts`). It shows the newest lines that fit, newest last,
older ones fading out at its top. It **does not scroll**, so there is no history to look back
through. It stays mounted while hidden, so a draft survives. Messages are cut at 120 characters
(`STUDY_GROUP_CHAT_MAX_CHARS`), any language.

**The message area** (`StudyGroupMessages.tsx`, `seatLayout.ts` → `MESSAGE_AREA_BOX`) is the open
near side of the circle, below every member, so that no one's cards reach it at rest or lowered. It shows **one line, the
newest**, in a white speech bubble at most **180 px wide** and **2 rows** of 16 px
type tall, ending in "…"; a new line replaces it at once. With the cards up it
fades after 7 s; with the chat open it stays. It takes no presses.

**The stem** (`messageTail.ts`, pinned by `__tests__/messageTail.test.ts`) is a stub, 8 px wide
and 8 px long, aimed straight at the speaker's head. It only points: it reaches neither the pawn nor
any resting cards. The viewer has no pawn on their own screen, so theirs points down. A speaker who
has left gets none. Only chat messages have a stem: an announcement (a milestone) is a plain bubble.

**Name colours** (`roomFeed.ts` → `inkFor`; `theme/colors.ts` → `SPEAKER_INKS`). Each speaker gets a
random one of 8, never one another speaker holds, and keeps it for the visit. Colours go by seat,
not by name (two Guests differ), and are picked on each device, so two viewers may see the same
person in different colours.

**Lines** live in a module store, `roomFeed.ts`, cleared when the visit ends; both views draw them
through `RoomLineText.tsx`. Names are `displayName` (name, else `@username`), or Guest. The
milestone comes from `useCardsSeenMilestone` → `onReached`, posted when the count is learned; the
confetti over the card is unchanged.

## 5b. Reactions

`reactions.ts` (the set, `reactionIndexAt`), `StudyGroupReactionButton.tsx`, `reactionFloat.ts`.

👋 👍 ❤️ 😂 🎉 💪 😭 😴 🔥 😕, as the phone's own emoji.

- **Press and hold** raises the row; sliding onto a reaction lifts it clear of the finger;
  releasing there sends it, and releasing anywhere else sends nothing.
- A quick **tap** (or the keyboard) leaves the row open to tap instead.
- On the others' screens it is a `MemberGesture` of type `reaction`, and the emoji rises from the
  member's pawn. The sender has no pawn on their own screen, so it rises from the button.
- **Corner:** `HintPawn` reports `HintPawnPresence`. `standing` moves the button to the pawn's
  right and shifts the More Info pill right to make room (`MORE_INFO_SHIFT_PX`); `speaking` hides
  the button.

## 6. Who sits together

Pure matching module, no I/O. Inputs: `users."geoCell"` (`ArenaDAL.getGeoCell`), decoded by
`server/utils/geohashCenter.ts` → `geohashCenter`; `StarterPacksService.estimateLevel`;
`user_blocks`.

**With a location.** For each room with a free seat, add the newcomer, recompute the centre,
and keep the room only if **every** member, the newcomer included, is within 20 miles of it.
Checking everyone stops a room creeping across a region one join at a time. Of the rooms that
pass, take the **fullest**, then the nearest. If none pass, open a new room.

**Without a location.** The same, with "same estimated level" in place of the radius. Located
and unlocated learners do not share rooms.

- `geoCell` is a tile of about 5 km, so distances are right to a few kilometres.
- A departure moves the centre but never ejects anyone.
- **Blocks:** a room holding anyone the newcomer has blocked, or been blocked by, is skipped.
  The read is one query for the whole room. A block made mid-session separates the pair
  without saying why ([FOLLOW_FEATURE.md](./FOLLOW_FEATURE.md) § "Blocking").
- **Known gap:** two half-empty rooms nearby do not merge.

## 7. Transport

A WebSocket, not webhooks: webhooks are server-to-server calls and cannot reach a phone.
Path `/api/studyGroups/socket`, registered through `server/routes/socketUpgrade.ts` →
`registerSocketPath`, with the `hello` handshake from `server/utils/socketAuth.ts`.

| Direction | Message | Carries |
|---|---|---|
| → server | `hello` | token, language |
| → server | `flip`, `undo`, `rest` | nothing |
| → server | `drag` | x, y as fractions of card width, any direction, not clamped to the swipe; at most 20 per second |
| → server | `release` | `left`, `right` or `snap` |
| → server | `reaction` | a reaction id from the fixed set |
| → server | `chat` | `open`: the chat box is up, or away again |
| → server | `say` | a chat line, at most 120 characters |
| → server | `milestone` | nothing; the server reads the count itself |
| server → | `room` | full roster in join order (seat id, name), which entry is you, each stack's state |
| server → | `member` | seat id plus one of the gesture messages, a chat line or a milestone |

- **Full snapshot on every roster change**, so a reconnect needs no replay (Imposter's rule).
- **Receivers glide to each drag sample** over 75 ms (1.5 × `DRAG_SAMPLE_MS`), so 20 messages
  per second look smooth. A `release` is never dropped; a stale `drag` may be.
- **The server validates and clamps**: finite numbers only, bounded range, small frames, and a
  per-socket rate limit. It relays only to the sender's own room.
- **Never sent:** user ids, location, distance, level, or why these people are together.
  Seat ids are random per room.

## 8. Data model

**No tables or columns.** Rooms live in server memory, as Imposter's do, so a restart or
deploy ends every room and clients rejoin. This relies on there being one backend process.

## 9. Layers

| Layer | Piece (proposed) |
|---|---|
| Contract | `server/contracts/studyGroups.ts`: messages, room size, radius, path |
| Route | `server/routes/studyGroupRoutes.ts` → `attachStudyGroupSocket` |
| Controller | `server/controllers/StudyGroupController.ts`: handshake, parsing |
| Service | `server/services/studyGroups/`: `StudyGroupService` (rooms, relay), `matching.ts` (pure) |
| DAL | `ArenaDAL.getGeoCell` as is; one new batch read on `IUserBlockDAL` |
| Client API | `src/api/studyGroupSocket.ts` |
| Client feature | `src/features/studyGroups/`. Built: `StudyGroupArea`, `StudyGroupStack`, `StudyGroupPawn`, `StudyGroupMessages` + `messageTail.ts` (pure), `StudyGroupChat`, `StudyGroupReactionButton`, `roomFeed.ts`, `reactions.ts`, `seatLayout.ts` + `pawnSize.ts` (pure), `cardFlight.ts` (a swiped card's exit), `memberGesture.ts` (the gesture shapes the socket will carry), `fakeMembers.ts` + `useFakeMemberGestures.ts` + `useFakeMemberChatter.ts` (§ 10). Proposed: `useStudyGroup` (the socket) |
| Flag | `FEATURE_FLAGS.studyGroups`, gating the socket and the area |

**Naming:** "Study Challenge" is a different, flagged-off feature. Keep `studyGroup` in full.

## 10. Fake members (feature testers)

`src/features/deckTower/StudyGroupMembersToggle.tsx`; `src/features/studyGroups/fakeMembers.ts`,
`useFakeMemberGestures.ts`; mounted by `FlashcardsLearnPage.tsx` behind `testingFeatures`.

The "Group: N" chip on td's tester settings row seats **0–3** fake members, kept per device
(`localStorage` `deckTower.fakeStudyGroupMembers`, default 0). It applies to every world's next
study session. Each fake member runs its own loop of flips, drags, swipes, let-gos and the odd
undo, sent in the same shapes as real gestures will be. Drags wander anywhere around the stack
before the swipe. `useFakeMemberChatter.ts` has them chat, react and reach milestones now and then,
and answer what the viewer says; a member who speaks finishes their card, lowers their hand, says it
and goes back.

## 11. Privacy

- **Always on** (confirmed by the owner, 2026-12-17) means a learner is seen (by name, if names return), with their right and wrong swipes, by up to 3
  strangers, with no notice and no way out except blocking each person. Blocking needs a way
  to reach that person from the room, which does not exist (Q2).
- **It is a new use of the stored location.** ARENA_FEATURE.md § 5.2 says the cell is "never
  used for anything else" without a new consent conversation, and the weather effects already
  became a second reader. This feature overrides that rule by the owner's decision.
- Nothing on screen may say or hint that members are nearby.
- Names are typed by users and unmoderated, as on the arena board.
- **Chat is free text between strangers.** App Store and Play rules for user-generated content ask
  for a way to report it and to block its author, and Apple also for filtering. None exists here
  yet (Q7), and chat must not go live without it.

## 12. Question log

| # | Question | Draft answer |
|---|---|---|
| Q1 | Where does the name go? A full room left no free row when it held 6 | **Dropped for now** (owner, 2026-12-17). `StudyGroupMember.name` stays in the data |
| Q2 | Can a member be tapped (profile, block)? | Not in v1: the area takes no presses |
| Q3 | No-location rooms: same level only, or neighbouring levels too? | Same level first, then one level either side if no such room has a seat |
| Q4 | Should an idle member (no gesture for minutes) keep their seat? | Yes, until they leave the flp |
| Q5 | Is 144 px the right height on a real device? | To be measured (§ 2) |
| Q7 | How are chat messages reported, filtered, and their authors blocked? | Open. Needed before chat reaches learners (§ 11) |
| Q6 | Does "always on" stand, given § 11? | **Answered 2026-12-17:** yes. A switch comes later, behind a paywall |
