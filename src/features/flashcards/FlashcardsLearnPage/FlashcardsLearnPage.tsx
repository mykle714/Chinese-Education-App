import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
import { Box, Tooltip, Typography, useMediaQuery, useTheme } from "@mui/material";
import StyleIcon from "@mui/icons-material/Style";
import PawnLoader from "../../../components/PawnLoader";
import { useAuth } from "../../../AuthContext";
import type { Language } from "../../../types";
import ProvisionalSortOffer from "../../../components/ProvisionalSortOffer";
import { ContentArea, MoreInfoPill } from "./styled";
import type { AnotherSetOffer, LendCardActions, ReadyOutKind } from "./ReadyOutCardLayer";
import { afterNextPaint } from "../../../utils/afterNextPaint";
import { useEventCallback } from "../../../hooks/useEventCallback";
import { TOWER_CARD_FLIP_MS } from "../constants";
import { playBreakAway, playBreakReturn, playBreakToolsReturn } from "./gameBreak/breakMotion";
import { SIZE, WEIGHT, TRACKING } from "../../../theme/scale";
import { useCardDrag } from "./useCardDrag";
import { useCardGestureSurface } from "./useCardGestureSurface";
import { useWorkingLoop, type CardDragControls } from "./useWorkingLoop";
import { useCardIconEditor } from "../../../cardIcons/editor/useCardIconEditor";
import { useToolbarInset } from "../../../cardIcons/editor/useToolbarInset";
import { useCardSlotPadding } from "./useCardSlotPadding";
import TowerStudyHeader from "./TowerStudyHeader";
import FloatingCornerPlate, { FLOATING_CORNER_PLATE_EDGE_PX } from "../../../components/FloatingCornerPlate";
import type { FlpTowerHost } from "./flpTowerHost";
import { TOWER_STUDY_FONT } from "../../../theme/towerPlate";
import StudyGroupArea from "../../studyGroups/StudyGroupArea";
import StudyGroupChat from "../../studyGroups/StudyGroupChat";
import StudyGroupReactionButton from "../../studyGroups/StudyGroupReactionButton";
import { useFakeMembers } from "../../studyGroups/fakeMembers";
import { clearRoomFeed, postChat, postMilestone, VIEWER_SPEAKER_ID } from "../../studyGroups/roomFeed";
import { setMinutePointsPaused } from "../../../minutePoints/minutePointsPause";
import { displayName } from "../../../utils/displayName";
import { useCardsPullDown } from "./useCardsPullDown";
import InfoCardSection from "./InfoCardSection";
import { getBreakdownItems as buildBreakdownItems } from "../../../utils/breakdownUtils";
import { useEipTabs } from "./useEipTabs";
import EipTabStrip from "./EipTabStrip";
import { useEipOverflowNotice } from "./useEipOverflowNotice";
import { useNotificationFor } from "../../../components/notifications/useNotify";
import { useLearningToggle } from "../../../hooks/useLearningToggle";
import FlashCardSection, { BELOW_CARD_BAND_PX, ChineseBlock, EnglishBlock } from "./FlashCardSection";
import { useGameBreak } from "./gameBreak/useGameBreak";
import { useBreakClears } from "./gameBreak/useBreakClears";
import { useForcedBreak } from "./gameBreak/forcedBreak";
import GameBreakArea from "./gameBreak/GameBreakArea";
import GameBreakCard from "./gameBreak/GameBreakCard";
import GameBreakResultCard from "./gameBreak/GameBreakResultCard";
import { useCardsSeenMilestone } from "./useCardsSeenMilestone";
import type { CardsSeenToday } from "../../../../server/contracts/wire";
import { useWritingFlashcard } from "./useWritingFlashcard";
import HintPawn, { HINT_PAWN_FOOTPRINT_PX, type HintPawnPresence } from "./hintPawn/HintPawn";
import type { GameBreakPhase } from "./gameBreak/useGameBreak";
import { pawnHintFor } from "./hintPawn/pawnHints";
import { useDeckReviewHint } from "./hintPawn/useDeckReviewHint";
import { useHintPawnEnabled } from "../../../hooks/useHintPawnSetting";
import CardIconCanvas from "../../../cardIcons/editor/CardIconCanvas";
import { measureDefaultTextCenters } from "../../../cardIcons/cardTextLayout";
import CardEditToolbar, { TOOLBAR_DROPDOWN_SELECTOR } from "../../../cardIcons/editor/CardEditToolbar";
import CardEditPanel from "../../../cardIcons/editor/CardEditPanel";
import IconPickerDialog from "../../../components/IconPickerDialog";
import { iconSearchTerm, resolveSelectedSenseIndex, resolveDisplayDefinition } from "../../../utils/definitionUtils";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Button,
} from "@mui/material";
import { clearWritingDraft } from "../../../components/handwriting/writingDraftStore";
import { useTestingFeatures } from "../../../hooks/useTestingFeatures";
import { useTTS } from "../../../hooks/useTTS";
import { useFlashcardLearnSettings } from "../../../hooks/useFlashcardLearnSettings";
import type { SideOneLanguage } from "../types";
import { useLockStickerScene } from "../../../stickers/stickerSceneLock";

/**
 * The strip kept clear above the card, px. A button rail stood there until 2026-12-17; the
 * strip stays because the card's size and the icon editor's advanced toolbar, which lands on
 * it, are both laid out around it (docs/CARD_ICON_LAYOUT.md).
 */
const CARD_SLOT_TOP_STRIP_PX = 65;
/** The reaction button's left edge while the hint pawn stands in its corner, px. */
const REACTION_BESIDE_PAWN_PX = HINT_PAWN_FOOTPRINT_PX + 4;
/**
 * How far More Info then moves right of centre, px: to the middle of what is left between the
 * reaction button and the exit plate, which the button would otherwise run into.
 */
const MORE_INFO_SHIFT_PX = Math.round((REACTION_BESIDE_PAWN_PX - FLOATING_CORNER_PLATE_EDGE_PX) / 2);
/**
 * The game-break phases in which the hint pawn is `away` — thrown off the left edge, back
 * when the cards return (docs/HINT_PAWN.md § "Game breaks"). The title phase joins them only
 * once Play is tapped (`playPending`); `skipping` uncovers the cards, so it is not here.
 */
const PAWN_AWAY_PHASES: ReadonlySet<GameBreakPhase> = new Set(["growing", "playing", "shrinking", "results", "leaving"]);

interface FlashcardsLearnPageProps {
    /**
     * The Deck Tower hosting this session: the flp runs only inside the tower, laid over
     * its scene (FlpTowerHost; docs/DECK_TOWER.md § "Studying the tower"). The standalone
     * `/flashcards/learn` route was deleted on 2026-11-04 with the old Home page, whose
     * study hand was its only launcher.
     */
    tower: FlpTowerHost;
}

const FlashcardsLearnPage: React.FC<FlashcardsLearnPageProps> = ({ tower }) => {
    // Part of the Deck Tower page, whose tab title the session leaves alone.
    // Mounted under the tower but not being studied (FlpTowerHost `parked`).
    const parked = tower.parked;
    // Whether a PawnLoader mounted from inside the session may show. PawnLoader portals to
    // the phone frame, out of a parked layer's clip, so a background session's loader would
    // draw over the tower; and while the count card covers the cards the tower's own loader
    // speaks for the wait. The whole-page loading branch below applies the same gate
    // (docs/DECK_TOWER.md § "Loading feedback").
    const loaderAllowed = !parked && !tower.cardsCovered;
    const { token, user } = useAuth();
    // The arrival notice for lent cards. Shown once per session: it opens as soon as
    // the loop reports a lent card and stays dismissed for the rest of the session,
    // so a mid-session refill that lends another card doesn't re-interrupt the learner.
    // The out-of-ready-cards card on top of the stack (§ "Running out of ready cards"
    // below; ReadyOutCardLayer → ReadyOutKind), or null.
    const [readyOut, setReadyOut] = useState<ReadyOutKind | null>(null);
    const readyOutUp = readyOut !== null;
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));
    // The session's BAR is the tower world being studied, always in Study Mix.
    // `reading` — the READING flp (docs/READING_WRITING_CENTERS.md § Phase 4): hanzi-only
    // front, narration only after the flip, every mark a reading mark (flpFaceSteering).
    const flpWorld = tower.world;
    const readingMode = flpWorld === 'reading';
    // `writing` — the WRITING flp (docs/WRITING_PRACTICE_REWORK.md § 3): the same card,
    // with its faces drawn by useWritingFlashcard (FlashCardSection's `writingFace`), and
    // marks are per character.
    const writingMode = flpWorld === 'writing';
    // Only tone colour is read from the shared learn settings. The shared `showPinyin`
    // pref is deliberately NOT read here: flp pinyin is fixed by the bar (normal flp
    // always shows it; the reading flp hides it on the question face) — see
    // FlashCardSection's `readingMode`.
    const { settings: { showPinyinColor } } = useFlashcardLearnSettings();

    const tts = useTTS();

    // Bridge ref handed to useWorkingLoop so it can read/drive the card-drag layer
    // (flip state + drag-position reset) without a render-time dependency on
    // useCardDrag, which is initialized below. Populated with no-ops up front and
    // re-pointed at the real drag controls after useCardDrag runs (latest-ref
    // pattern — see assignment after the useCardDrag call).
    const cardDragRef = useRef<CardDragControls>({
        resetCard: () => {},
        restoreFlipped: () => {},
        resetDragPosition: () => {},
    });

    // Same latest-ref bridge for the game break's counter (docs/FLP_GAME_BREAKS.md § 1):
    // useGameBreak needs the loop useWorkingLoop returns, and useWorkingLoop reports each
    // dismiss / undo to it — so it is re-pointed after useGameBreak runs, below.
    const breakCountersRef = useRef<{ dismissed: () => void; undone: () => void }>({
        dismissed: () => {},
        undone: () => {},
    });
    // And for the cards-seen milestone (useCardsSeenMilestone, docs/DECK_TOWER.md § "Cards
    // seen today"): it reads the break's phase, so it too runs after useGameBreak.
    const cardsSeenSinkRef = useRef<(seen: CardsSeenToday) => void>(() => {});

    // Working-loop domain: fetch, card-stack state machine, mark/undo, side-one
    // language. See useWorkingLoop for the full state machine + retry logic.
    const {
        workingLoop,
        currentEntry,
        nextEntry,
        deepEntry,
        deepSideOneLanguage,
        loading,
        error,
        isAnimating,
        lastMarkUndoSnapshot,
        activeFrontSlot,
        flyOut,
        frontVacated,
        currentSideOneLanguage,
        nextSideOneLanguage,
        handleCardDismiss,
        handleUndoLastMark,
        clearUndo,
        provisionalReviewed,
        replaceGameCleared,
        lendMode,
        enableLend,
        resetLend,
    } = useWorkingLoop({
        token,
        world: flpWorld,
        prefetch: tts.prefetch,
        cardDragRef,
        onDismissed: () => breakCountersRef.current.dismissed(),
        onUndone: (wasCorrect, lent) => {
            breakCountersRef.current.undone();
            tower.onUndone(wasCorrect, lent);
        },
        onMarked: tower.onMarked,
        onCardsSeenToday: (seen) => cardsSeenSinkRef.current(seen),
    });

    // A tower session tells its host whether its deal is in and holds a card: the host
    // waits on it before diving, and re-deals a parked session dealt empty. NOT the loop's
    // size: the tower's count is its own figure (docs/DECK_TOWER.md § "Running out of
    // ready cards").
    const onTowerLoopChange = tower.onLoopChange;
    const hasCard = currentEntry !== null;
    useEffect(() => {
        onTowerLoopChange({ loading, hasCard });
    }, [onTowerLoopChange, loading, hasCard]);

    // The front card's identity — what every per-card reset keys on (flip, eip, the
    // writing draft). The card's id, NOT `currentIndex`: an index can stay put while the
    // card under it is swapped (a one-card loop's replacement lands at 0 again — it
    // arrived flipped, 2026-11-22) and move while the card stays (a removal behind the
    // front re-anchors it — that un-flipped the card being studied and closed its eip).
    const frontCardId = currentEntry?.id ?? null;

    // Drag/flip logic. Depends on the working loop's isAnimating + front card,
    // and feeds dismisses back into it via handleCardDismiss.
    const {
        cardRef,
        dragPosition,
        isFlipped,
        setIsFlipped,
        resetCard,
        restoreFlipped,
        resetDragPosition,
        cancelPress: cancelDragPress,
        showSwipeHint,
        showTapToFlipHint,
        shakeNonce,
        handlers,
    } = useCardDrag(isAnimating, handleCardDismiss, frontCardId, TOWER_CARD_FLIP_MS);

    // Writing flp (`?world=writing`): the same card, drawn with the writing face. The
    // card never follows a drag — a tap (or swipe attempt) on the front submits (or
    // wiggles the card while a cell is still empty), and one on its back sends it off.
    // See useWritingFlashcard and docs/WRITING_PRACTICE_REWORK.md § 3.
    const writing = useWritingFlashcard({
        enabled: writingMode,
        entry: currentEntry,
        isFlipped,
        isAnimating,
        flip: () => setIsFlipped(true),
        dismiss: (direction, attempt) => void handleCardDismiss(direction, attempt),
        loaderAllowed,
    });

    // Keep the bridge ref pointing at the live drag controls every render. Its `resetCard`
    // means "this card starts over on Side 1", so on the writing bar it also wipes the
    // graded attempt (resetAttempt) — needed when the SAME card comes back as the front
    // without an id change: the last card's incorrect return (useWorkingLoop →
    // FlyOut.returnsAlone). Every other caller swaps in a new card, whose id change resets
    // the attempt anyway, so the extra wipe there is a no-op.
    cardDragRef.current = {
        resetCard: () => {
            resetCard();
            writing.resetAttempt();
        },
        restoreFlipped,
        resetDragPosition,
    };

    // ── Custom card icon layout (edit mode) ───────────────────────────────────
    // All fie editor state + actions live in useCardIconEditor. See docs/CARD_ICON_LAYOUT.md.
    const {
        editMode,
        advMode,
        useMode,
        useModeAvailable,
        designTray,
        canSave,
        toggleAdv,
        toggleUse,
        advDraft,
        selectedIcon,
        textDraft,
        selectedText,
        snapMove,
        snapRotate,
        snapResize,
        textForeign,
        textEnglish,
        cardColor,
        advHistory,
        advFuture,
        savingLayout,
        saveError,
        iconSearchOpen,
        lastIconQuery,
        resetConfirmOpen,
        canReset,
        selectedLocked,
        displayCurrentEntry,
        displayNextEntry,
        editingCurrentEntry,
        pickerPrefetched,
        selectTarget,
        setTextDraftBoth,
        setIconSearchOpen,
        setLastIconQuery,
        setResetConfirmOpen,
        setSaveError,
        setTextForeign,
        setTextEnglish,
        setCardColor,
        setAdvDraftBoth,
        enterEdit,
        exitEdit,
        handlePickIcon,
        handleDeleteSelected,
        handleDuplicateSelected,
        handleAlign,
        handleMirror,
        handleToggleLock,
        handleToggleLockAt,
        handleReorder,
        handleToggleSnapMove,
        handleToggleSnapRotate,
        handleToggleSnapResize,
        handleNudgeMove,
        handleRotateStep,
        handleResizeStep,
        handleSaveLayout,
        handleResetConfirmed,
        persistSelectedSense,
        undoAdv,
        redoAdv,
        pushAdvHistory,
    } = useCardIconEditor({ currentEntry, nextEntry });

    // ── The study group (docs/STUDY_GROUPS.md) ────────────────────────────────
    // Testers only: its members are fake until the room server is built. The chat box takes
    // the cards' place while they are pulled off the bottom of the screen (useCardsPullDown).
    const testingFeatures = useTestingFeatures();
    const groupMembers = useFakeMembers();
    const inStudyGroup = testingFeatures && !parked && groupMembers.length > 0;
    const groupSpeaker = { id: VIEWER_SPEAKER_ID, name: !user || user.isGuest ? "Guest" : displayName(user) };
    const chatPanelRef = useRef<HTMLDivElement | null>(null);
    const [chatWanted, setChatWanted] = useState(false);
    const chatOpen = chatWanted && inStudyGroup;
    // What was said belongs to the visit, as the room does. On the visit's END only: other
    // worlds' sessions are mounted too, parked, and must not clear the studied one's lines.
    useEffect(() => {
        if (parked) return;
        return () => {
            setChatWanted(false);
            clearRoomFeed();
        };
    }, [parked]);
    // Chatting is not studying: no minutes while the cards are away (as in the icon editor,
    // which cannot be open at the same time).
    useEffect(() => {
        if (!chatOpen) return;
        setMinutePointsPaused(true);
        return () => setMinutePointsPaused(false);
    }, [chatOpen]);
    const sendGroupChat = (text: string) => postChat(groupSpeaker, text);
    // The hint pawn shares the reaction button's corner (HintPawnPresence).
    const [pawnPresence, setPawnPresence] = useState<HintPawnPresence>("gone");
    const reactionBesidePawn = inStudyGroup && pawnPresence === "standing";

    // ── Game breaks (docs/FLP_GAME_BREAKS.md) ────────────────────────────────
    // Every BREAK_INTERVAL cards the stack holds an empty slot instead of a card, and the
    // dismiss of the card before it raises the game area. Not while the card editor is
    // open: the editor locks the card, and a break would land on top of an unsaved draft.
    // A feature tester's pin (the tower's ForcedBreakPicker) applies to a studied session
    // only: a parked one must not plan and prefetch a break nobody is looking at.
    const forcedBreakKey = useForcedBreak(flpWorld, !parked && testingFeatures);
    const gameBreak = useGameBreak({
        userId: user?.id,
        world: flpWorld,
        language: (user?.selectedLanguage ?? "zh") as Language,
        workingLoop,
        disabled: editMode,
        forcedKey: forcedBreakKey,
    });
    breakCountersRef.current = { dismissed: gameBreak.noteDismissed, undone: gameBreak.noteUndone };
    // The every-25 celebration: over the stack, or on the break's results card when the
    // game had the screen (useCardsSeenMilestone).
    const cardsSeen = useCardsSeenMilestone({
        language: user?.selectedLanguage ?? "zh",
        breakPhase: gameBreak.phase,
        // Told to the study group too, in the middle of the circle.
        onReached: (count) => {
            if (inStudyGroup) postMilestone(groupSpeaker, count);
        },
    });
    cardsSeenSinkRef.current = cardsSeen.noteSeen;
    // The header draws no undo button while any break phase is up (`buttonsHidden={breakUp}`,
    // below), so this lock now matters only for an undo tapped just before the break card
    // surfaced (useWorkingLoop queues a tap made mid-fly-out): one landing on the title card
    // still cancels the break (useGameBreak → `noteUndone`). Past Play the break is under
    // way, and undo would edit a card the learner can't see.
    const stackIsCards = gameBreak.phase === "cards" || gameBreak.phase === "title";
    // The out-of-ready-cards card locks undo too: the loop under it is being (or has been)
    // re-dealt, and the deal clears the snapshot anyway.
    const breakLocksUndo = !stackIsCards || readyOutUp;

    // ── Running out of ready cards (docs/DECK_TOWER.md § "Running out of ready cards") ──
    // The loop deals only the learner's own OFF-COOLDOWN cards until they are spent. The
    // loop running dry during a visit (and not mid-break: a break's clears refill on their
    // own) is the moment:
    //   - lend switch OFF → turn it on and re-deal (`pending`). `enableLend` flips `loading`
    //     in the same batch, so the next render already waits on the new deal;
    //   - the re-deal lands with cards → `lend`: "End of the deck!", over the first lent
    //     word, with three plates — Continue (or a swipe) sends it off and study carries on
    //     on the lent words; "Add more cards" leaves for acp; "Call it a day!" is the back
    //     exit (`readyOutLend` below);
    //   - nothing to deal even with the switch on (a focused world or the writing world never lends; or the
    //     dictionary has nothing left) → `done`: "Done for the day!" (+ confetti), which stays,
    //     or "Set complete!" with a "Do another N" button (`readyOutAnother` below).
    // A visit that starts dry (a tap on the empty tower) goes straight down this path.
    // The tower is not told any of it: its count is its own and simply stands at 0.
    const loopDry = !parked && !loading && !hasCard && gameBreak.phase === "cards";
    // Whether this visit has shown a card yet. A visit that runs dry WITHOUT one (a tap on
    // an empty tower) titles the lend card "Empty deck!" instead of "End of the deck!"
    // (`readyOutEmptyDeck`). Declared before the dry effect so a card in the same commit
    // counts; cleared by the parking effect when the visit ends.
    const visitSawCard = useRef(false);
    useEffect(() => {
        if (!parked && hasCard) visitSawCard.current = true;
    }, [parked, hasCard]);
    const [readyOutEmptyDeck, setReadyOutEmptyDeck] = useState(false);
    useEffect(() => {
        if (!loopDry) return;
        if (!lendMode) {
            setReadyOutEmptyDeck(!visitSawCard.current);
            setReadyOut("pending");
            enableLend();
            return;
        }
        setReadyOut("done");
    }, [loopDry, lendMode, enableLend]);
    useEffect(() => {
        if (readyOut !== "pending" || loading) return;
        setReadyOut(hasCard ? "lend" : "done");
    }, [readyOut, loading, hasCard]);
    // ── "Do another" (docs/FOCUS_MODE.md § 3a) ──
    // A spent focus set with more to deal offers it on the `done` card. The tap asks the host
    // for the cards (`asking`), then re-deals this loop (`dealing`): the lend switch is always
    // on under a `done` card, so switching it off (`resetLend`) is that re-deal, and the new
    // set runs out the same way the first one did. The card stays up meanwhile and flies off
    // once a card lies under it. `size` is kept from the tap: the host's figure moves on to
    // the set after this one while the card is still showing.
    const [anotherDeal, setAnotherDeal] = useState<{ stage: "asking" | "dealing"; size: number } | null>(null);
    const anotherSet = tower.anotherSet;
    const onDealAnother = useCallback(async () => {
        if (!anotherSet) return;
        setAnotherDeal({ stage: "asking", size: anotherSet.size });
        const ready = await anotherSet.deal();
        // Nothing came (the host has said why, or will withdraw the offer): the button is back.
        if (ready === 0) {
            setAnotherDeal(null);
            return;
        }
        // Both are no-ops if the visit ended meanwhile (the parking effect cleared them).
        setAnotherDeal((deal) => deal && { ...deal, stage: "dealing" });
        resetLend();
    }, [anotherSet, resetLend]);
    // The re-deal came back with nothing after all (it failed): drop out of the deal, and
    // `loopDry` above brings the `done` card round again.
    useEffect(() => {
        if (anotherDeal?.stage === "dealing" && !loading && !hasCard) setAnotherDeal(null);
    }, [anotherDeal, loading, hasCard]);
    const readyOutAnother = useMemo<AnotherSetOffer | null>(() => {
        const size = anotherDeal?.size ?? anotherSet?.size;
        if (size === undefined) return null;
        const stage = anotherDeal === null ? "offered" : anotherDeal.stage === "dealing" && !loading && hasCard ? "dealt" : "dealing";
        return { size, onDeal: () => void onDealAnother(), stage };
    }, [anotherDeal, anotherSet, loading, hasCard, onDealAnother]);
    // The top card has flown off (`lend`, or `done` onto a new focus set): the word under it
    // is the top card now.
    const onReadyOutCardGone = useCallback(() => {
        setReadyOut(null);
        setAnotherDeal(null);
    }, []);
    // A session that never lends: a focused world, and the writing world, whose deck is
    // the characters of the learner's own words (the server refuses to lend into it —
    // OnDeckVocabService.canLendProvisional; docs/WRITING_PRACTICE_REWORK.md § 3d).
    const neverLends = tower.focused || flpWorld === "writing";
    // What running dry WILL show, as far as is known before the deal: the lend card, unless
    // the switch is already on (the loop is lent words; nothing more comes) or the session
    // never lends — then "Done for the day!". It can still be wrong when the
    // dictionary has nothing left to lend; the top card then corrects it.
    const readyOutNext: Exclude<ReadyOutKind, "pending"> = lendMode || neverLends ? "done" : "lend";
    // The card BEHIND the loop's last card (ReadyOutCardLayer `backing`): there is no word
    // behind it, so the learner sees what comes after it — while it is the only card, and
    // through the render the loop runs dry in, until the top card takes over. Not during a
    // game break, whose card takes the back position.
    const readyOutBacking = !parked && !readyOutUp && gameBreak.phase === "cards"
        && (workingLoop.length === 1 || loopDry) ? readyOutNext : null;
    // A `pending` card shows what the backing card promised (the switch was off, so the
    // only question is whether the session lends), rather than blanking between the two.
    const readyOutLook: Exclude<ReadyOutKind, "pending"> = neverLends ? "done" : "lend";
    // The tower takes the game's cleared cards off as the game goes away.
    const breakGameUp = gameBreak.phase === "growing" || gameBreak.phase === "playing";
    const onTowerGameBreakChange = tower.onGameBreakChange;
    useEffect(() => {
        onTowerGameBreakChange(breakGameUp);
    }, [onTowerGameBreakChange, breakGameUp]);
    // A card the game cleared leaves the tower AND the working loop, so the flp does not
    // deal it again straight after the game (docs/FLP_GAME_BREAKS.md § 4a).
    const onBreakCardCleared = useBreakClears(breakGameUp, replaceGameCleared, tower.onGameCardCleared);

    // ── Leaving the session ──────────────────────────────────────────────────
    // flp accumulates lent cards for the whole session (the working loop refills as
    // the learner goes), so the offer to keep them can only be made on the way OUT.
    // The back arrow is NEVER held up by it: the tap leaves at once, and the offer is
    // raised on the tower the learner lands on (docs/PROVISIONAL_CARDS.md § 5 "On flp").
    //   - `exitOfferPending`: the back tap asked for the offer; it opens when the climb-out
    //     lands, i.e. on the parked edge below (the session stays mounted, parked, under
    //     the tower — and the popup portals to the phone frame, out of the parked layer).
    //   - `exitOfferWords`: the reviewed lent words SNAPSHOT at the tap, so the offer
    //     names exactly what this visit left with.
    const [exitOfferOpen, setExitOfferOpen] = useState(false);
    const exitOfferPending = useRef(false);
    const [exitOfferWords, setExitOfferWords] = useState<string[]>([]);
    const closeExitOffer = useCallback(() => setExitOfferOpen(false), []);

    // The ContentArea — the anchor for the game break's tool/stack motion and the measure
    // root for the toolbar/card-slot hooks below.
    const contentAreaRef = useRef<HTMLDivElement | null>(null);

    /**
     * Perform the real exit, closing the offer first if it is up. The session never
     * leaves the page: the tower flies its camera back out (docs/DECK_TOWER.md
     * § "Studying the tower").
     */
    const onTowerExit = tower.onExit;
    const leaveSession = useCallback(() => {
        if (editMode) exitEdit();
        // The cards glide home from the chat as the count card lands on them.
        setChatWanted(false);
        onTowerExit();
    }, [editMode, exitEdit, onTowerExit]);

    /**
     * Back arrow. In edit mode it first cancels the edit (discarding the draft,
     * unpausing minute points) — that happens inside `leaveSession`. It always leaves
     * immediately; when the session REVIEWED lent cards it also queues the sort offer,
     * which opens once the climb-out lands on the tower (the parked edge below).
     */
    const handleBack = useCallback(() => {
        // Queued on what was REVIEWED, not on what was shown: a session that never got
        // past its third card should not be asked about seven words the learner never saw.
        if (provisionalReviewed.length > 0) {
            exitOfferPending.current = true;
            setExitOfferWords(provisionalReviewed);
        }
        leaveSession();
    }, [provisionalReviewed, leaveSession]);

    // The "End of the deck!" card's ways out (ReadyOutCardLayer `lend`): "Call it a day!" is
    // the back exit (so the keep offer is queued exactly as the corner plate would), "Add
    // more cards" leaves the tower for acp — no keep offer there: acp is where cards are added.
    const towerNextReadyAt = tower.nextReadyAt ?? null;
    const towerOnAddCards = tower.onAddCards;
    const readyOutLend = useMemo<LendCardActions>(() => ({
        emptyDeck: readyOutEmptyDeck,
        nextReadyAt: towerNextReadyAt,
        onAddCards: towerOnAddCards,
        onCallItADay: handleBack,
    }), [readyOutEmptyDeck, towerNextReadyAt, towerOnAddCards, handleBack]);

    // ── Advanced-toolbar reservation ──────────────────────────────────────────
    // The three-row advanced toolbar is an absolute overlay, so it takes no flow height. These
    // refs feed useToolbarInset, which measures how far it intrudes past the card slot's top
    // padding; the slot reserves that much extra and the card re-centers in what's left. On a
    // roomy viewport the intrusion is 0 and nothing moves. (`contentAreaRef` is declared
    // above, with the Back exit.)
    const toolbarRef = useRef<HTMLDivElement | null>(null);

    // ── Card-slot padding ─────────────────────────────────────────────────────
    // Measured, not fixed: the slot's BOTTOM pad has to reserve the band the More Info pill
    // occupies, otherwise a height-bound card (any viewport short enough that the card fills
    // the slot's height before its width) runs its bottom edge into the pill. The TOP pad is
    // the elastic one — it shrinks on a short slot so the reservation costs the whitespace
    // above the card rather than the card itself. See cardSlotPadding in styled.ts.
    const cardSlotRef = useRef<HTMLDivElement | null>(null);
    const moreInfoPillRef = useRef<HTMLDivElement | null>(null);
    const cardSlotPad = useCardSlotPadding(cardSlotRef, contentAreaRef, moreInfoPillRef, CARD_SLOT_TOP_STRIP_PX, writingMode ? BELOW_CARD_BAND_PX : 0);

    // The card frame goes to the tower (its camera aims at it) AND to the hint pawn, which
    // clips its bubble to the space below it (docs/HINT_PAWN.md).
    const cardFrameElRef = useRef<HTMLDivElement | null>(null);
    const towerCardFrameRef = tower.cardFrameRef;
    const setCardFrame = useCallback(
        (el: HTMLDivElement | null) => {
            cardFrameElRef.current = el;
            towerCardFrameRef(el);
        },
        [towerCardFrameRef]
    );

    const toolbarInset = useToolbarInset(editMode && advMode, cardSlotRef, toolbarRef, cardSlotPad.top);

    // Hard-clear the preserved writing-practice draft when a card is marked (which
    // changes the front card) and when leaving the flp (cleanup on unmount).
    // (docs/HANDWRITING_RECOGNITION.md "Canvas / state lifecycle")
    useEffect(() => {
        clearWritingDraft();
        return () => clearWritingDraft();
    }, [frontCardId]);

    // Log the current card whenever it changes (covers both correct and incorrect advances).
    // Dumps the card object verbatim as it arrived from the server (no key-picking or
    // null→'none' coercion) so the console reflects the raw working-loop response.
    useEffect(() => {
        if (!currentEntry) return;
        console.log('Current card (raw):', currentEntry);
        // Working loop cards grouped by category
        const categories = ['Unfamiliar', 'Target', 'Comfortable', 'Mastered'] as const;
        const byCategory = Object.fromEntries(
            categories.map(cat => [cat, workingLoop.filter(c => c.category === cat)])
        );
        console.log('Working loop by category:', byCategory);
    }, [currentEntry, workingLoop]);

    const breakdownItems = buildBreakdownItems(currentEntry);

    // TTS narration: auto-play the Chinese word only while the CHINESE face is the
    // one on screen. The card has exactly two faces and the flip is one-way, so the
    // showing face's language is Side 1's when unflipped and its opposite once
    // flipped: a zh-first card narrates on Side 1 only, an en-first card on Side 2
    // only. Either way, exactly one play per card, and never over an English face.
    //
    // `isFlipped` is scoped to the card it was made on (useCardDrag), so this never
    // sees the outgoing card's flip on a freshly dismissed-to card. The cleanup
    // Narration is cancelled only when the CARD changes (or the card is covered: parked,
    // a break, the out-of-ready-cards card) — never by the flip. A zh-first card flipped
    // to its English face mid-utterance finishes saying the word (owner, 2026-11-17: flip
    // during audio, but don't interrupt it). CloudTTSProvider's cancel() bumps its
    // generation so an in-flight fetch is dropped before it reaches audio.
    const shownFaceLanguage: SideOneLanguage = isFlipped
        ? (currentSideOneLanguage === 'zh' ? 'en' : 'zh')
        : currentSideOneLanguage;
    const chineseVisible = shownFaceLanguage === 'zh';
    // A reading session narrates on the REVEAL instead: its question face is hanzi-only and
    // narrating it would hand the learner the pronunciation the card is asking them to read
    // (same rule as a reading Bubble Match run), but the answer face shows the reading, so
    // the audio plays once the card is flipped. Side 1 is always zh in reading mode, so
    // `chineseVisible` would wrongly count the answer face as "English" here.
    const narrateNow = readingMode ? isFlipped : chineseVisible;
    const breakUp = gameBreak.phase !== "cards";
    // A game break is a locked activity for the sticker scene: a sticker earned mid-game
    // waits for the break to end (docs/CALENDAR_STICKERS.md § 3a).
    useLockStickerScene(breakUp);
    // More Info and Customize grey out rather than vanish while what is under them is not a
    // word: a game break, the out-of-ready-cards card, or the moment the loop's last card has
    // just been passed (`frontVacated`).
    const cardActionsDisabled = breakUp || readyOutUp || frontVacated || !displayCurrentEntry;
    // The hint pawn (docs/HINT_PAWN.md): what it would say about the front card, and the
    // per-device switch (Settings → Display → Study helper). Memoised on the entry so the
    // pawn's bubble presence only reconciles when the card changes. On a dive's first card,
    // a review-heavy deck's deck-review line outranks the card's own hint (useDeckReviewHint).
    const hintPawnEnabled = useHintPawnEnabled();
    const deckReviewKey = useDeckReviewHint(parked, tower.readyBandCounts, displayCurrentEntry?.id ?? null);
    const pawnHint = useMemo(
        () => pawnHintFor(flpWorld, displayCurrentEntry ?? null, deckReviewKey),
        [flpWorld, displayCurrentEntry, deckReviewKey]
    );
    useEffect(() => {
        // Parked under the tower: nobody is looking at the card yet. It is narrated when the
        // visit starts (`parked` is a dep).
        // Likewise during a break: the next card waits under the break's card, unseen.
        // Not under the out-of-ready-cards card: the word there is hidden until it goes.
        if (!narrateNow || !currentEntry || parked || breakUp || readyOutUp) return;
        // autoSpeak is a no-op when autoplay is off, so the setting is enforced
        // in one place rather than re-checked at every narration site.
        tts.autoSpeak(currentEntry);
        // No cleanup here: the flip (narrateNow) must not cut the audio. The cancel lives
        // in the effect below, keyed on the card alone.
        // CONTENT IDENTITY ONLY. `tts.autoplay` is deliberately NOT a dep: it used to
        // be, and the off → on edge then re-ran this effect and narrated the card
        // already on screen just because the learner tapped the header audio chip.
        // Changing a setting is not a request to hear a word. The reverse direction
        // (turning audio off must stop an utterance) is handled once in useTTS.
        // tts.autoSpeak/cancel are stable across renders; depending on them would
        // re-fire narration on every settings change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [narrateNow, currentEntry?.id, parked, breakUp, readyOutUp]);
    // Cancel narration when the learner advances mid-utterance (or the card is covered).
    // Separate from the effect above so a flip — which changes narrateNow — doesn't.
    useEffect(() => () => tts.cancel(),
        // tts.cancel is stable (see above).
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [currentEntry?.id, parked, breakUp, readyOutUp]);

    // EIC modal sheet — opened by the centered "More Info" pill button.
    const [isEicOpen, setIsEicOpen] = useState(false);

    // Entry-tab system: tapping a breakdown/used-in row inside the EIP adds a
    // tab to the panel instead of stacking another panel on top. Each tab is
    // its own looked-up dictionary entry. The trail lives as long as the CARD does —
    // closing the panel keeps it, moving to the next card clears it (see closeEip and
    // the front-card effect). The active tab owns its own selected sub-tab, so the
    // page no longer tracks a separate selectedTab.
    const eip = useEipTabs();

    // The eip's Add key (EipAddKey), ADD-ONLY here: it shows only on a word the server
    // said was NOT in Learning when the word loaded (lent 'provisional' cards included,
    // so Add promotes them). After a tap it stays as "Added!" (still removable) while the
    // word is showing; the next load of that word (trail A → B → A, or reopening the eip)
    // re-evaluates it and the key disappears. Fed `null` while the panel is closed, which
    // leaves the hook inert (no fetch).
    // Docs: docs/EIP_SHEET_GESTURES.md § Add key.
    const eipLearningEntry = isEicOpen ? eip.activeTab?.entry ?? null : null;
    const eipLearning = useLearningToggle(eipLearningEntry, (eipLearningEntry?.language ?? "zh") as Language);
    const eipAddKeyShown = eipLearning.inLibraryOnLoad === false;
    // Notifications (docs/NOTIFICATIONS.md): the eip trail-full notice; the eip Add key's
    // failures only (a successful add/remove is shown by the key); and an icon-layout
    // save/reset failure (e.g. a backend PATCH error), so the editor stays open and the
    // learner knows the write didn't land.
    useEipOverflowNotice(eip.overflowSignal);
    useNotificationFor(eipLearning.error, eipLearning.clearError, { id: "flp-eip-learning-error", tone: "error", autoHideMs: 2500 });
    useNotificationFor(saveError, () => setSaveError(null), { id: "card-icon-save-error", tone: "error" });

    const openEicSheet = () => {
        if (!displayCurrentEntry) return;
        setIsEicOpen(true);
        // Seed the root tab from the OVERRIDE-MERGED entry, not the raw one: a sense
        // picked earlier this session lives in the editor's `selectedSense` override
        // until the working loop refetches, and the eip header's dd must match the card.
        eip.openForRoot(displayCurrentEntry);
    };

    // Keep an OPEN eip in step with a sense picked on the card underneath it. Entry tabs
    // hold a snapshot, so without this the panel header would keep rendering the previous
    // sense's dd after the learner switches senses on the flashcard. Keyed on the sense
    // value (not the entry object, whose identity changes every render) so this fires once
    // per actual pick. See docs/DEFINITION_CLUSTERS.md.
    useEffect(() => {
        if (!isEicOpen || !displayCurrentEntry) return;
        eip.syncEntry(displayCurrentEntry);
    }, [isEicOpen, displayCurrentEntry?.id, displayCurrentEntry?.selectedSense]); // eslint-disable-line react-hooks/exhaustive-deps

    // Closes the EIP (scrim tap or drag-dismiss). The TABS SURVIVE: the trail belongs to
    // the card, not to the panel, so reopening the sheet on the same card comes back to
    // the same drill-in chain on the same word. It is dropped when the card changes (the
    // front-card effect below), which is also when `openForRoot` would reseed it.
    const closeEip = useCallback(() => {
        setIsEicOpen(false);
    }, []);

    // ── A visit ends (parked again) ──────────────────────────────────────────
    // The working loop is KEPT for the next tap on the tower — that is the point of parking
    // (docs/DECK_TOWER.md § "Studying the tower" → "Parked sessions") — but what belongs to the visit is not:
    //   - undo: the tower's height was reconciled at the climb-out, so undoing last visit's
    //     mark would put a card back on a tower that already counted it;
    //   - the sort offer: a back tap that queued it opens it NOW — the camera has just
    //     landed on the tower (docs/PROVISIONAL_CARDS.md § 5 "On flp"). Un-parking closes
    //     it, so a quick re-tap on the tower never dives into a session under the popup;
    //   - the game break in progress (the COUNT toward the next one persists — a break
    //     left mid-way resumes one card before it; docs/FLP_GAME_BREAKS.md § 1);
    //   - the eip sheet: the next visit opens on the card, not on last visit's panel;
    //   - the card's flip: a card flipped but not yet marked goes back to Side 1, so a
    //     visit never opens on a revealed answer. `resetCard` (useCardDrag) is the same
    //     per-card reset a new card gets; the layer is already hidden (opacity 0) once
    //     parked, so the flip back is never seen. The writing card's "flip" is its
    //     graded submit, so its attempt is wiped too (useWritingFlashcard → resetAttempt)
    //     or Side 1 would come back showing last visit's graded ink.
    // Only the false → true edge (plus the true → false edge for the offer above): a
    // session that MOUNTS parked has nothing to clear.
    const wasParked = useRef(parked);
    useEffect(() => {
        if (!parked && wasParked.current) {
            exitOfferPending.current = false;
            setExitOfferOpen(false);
        }
        if (parked && !wasParked.current) {
            resetCard();
            writing.resetAttempt();
            clearUndo();
            setExitOfferOpen(exitOfferPending.current);
            exitOfferPending.current = false;
            gameBreak.reset();
            closeEip();
            // The lend switch belongs to the visit: the next one starts on the learner's
            // own ready cards again (re-dealt now, while parked, if the switch was on).
            resetLend();
            setReadyOut(null);
            setAnotherDeal(null);
            visitSawCard.current = false;
        }
        wasParked.current = parked;
    // `gameBreak.reset` changes with the break's phase; only the edge matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parked]);

    // The card editor and the EIP can't coexist — entering edit mode dismisses the
    // panel (and the More Info pill is disabled while editing, see MoreInfoPill below).
    // Key off editMode ONLY (rising edge): closeEip's identity churns every render
    // (useEipTabs returns a fresh object each render), so depending on it here would
    // re-run the effect every render and loop infinitely.
    useEffect(() => {
        if (editMode) closeEip();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editMode]);

    // Hint shown when the user taps the pill before flipping the card.
    // Auto-dismisses after a couple seconds, and clears immediately on flip.
    const [showFlipHint, setShowFlipHint] = useState(false);
    useEffect(() => {
        if (!showFlipHint) return;
        const t = setTimeout(() => setShowFlipHint(false), 2000);
        return () => clearTimeout(t);
    }, [showFlipHint]);
    useEffect(() => {
        if (isFlipped) setShowFlipHint(false);
    }, [isFlipped]);

    // More Info opens on the answer face only — except in wflp, where it opens on the
    // question face too (owner 2026-12-20): the writing card's eip is a study aid the
    // learner may want before writing, not a spoiler to hold back until the flip.
    const moreInfoReady = isFlipped || writingMode;

    const handleMoreInfoClick = () => {
        // Disabled while the card editor is open (the pill is also greyed out), and under
        // the out-of-ready-cards card (the word under it is hidden).
        if (editMode || readyOutUp) return;
        if (!moreInfoReady) {
            setShowFlipHint(true);
            return;
        }
        openEicSheet();
    };

    // ── Customize: flip to the answer first ──────────────────────────────────
    // The fie edits the answer face's design, so Customize (the header's pencil) pressed while
    // the question face is up first flips the card, the same as tapping it would.
    const revealAnswer = useEventCallback(() => {
        if (!isFlipped && !isAnimating) setIsFlipped(true);
    });

    // A Customize pressed on the question face has to wait out that flip before opening the
    // fie: `enterEdit` measures the answer face's text blocks (measureDefaultTextCenters),
    // and mid-flip they are rotated edge-on, so the seed positions would come out wrong.
    // Keyed by the entry it was pressed for, so a card that changes underneath the wait
    // (an undo, a fly-out) does not get the editor.
    const pendingCustomizeRef = useRef<number | null>(null);
    // The live front card's id, read by that delayed open (its closure would be stale).
    const currentEntryIdRef = useRef<number | undefined>(undefined);
    currentEntryIdRef.current = currentEntry?.id;
    useEffect(() => () => { if (pendingCustomizeRef.current !== null) window.clearTimeout(pendingCustomizeRef.current); }, []);

    // ── Stable props for the memoised FlashCardSection ───────────────────────
    // FlashCardSection is React.memo'd so that page state the card does not read (the eip
    // opening, its tab trail, the flip hint, the pill's hint) no longer re-renders the
    // whole card stack — opening the eip used to pay for that on the same frame as its own
    // mount. The memo only holds if every prop keeps its identity between renders, so the
    // EVENT handlers are routed through useEventCallback (stable identity, always the
    // latest closure). The writing card's `renderFace` is deliberately NOT wrapped: it is
    // called during render and its output follows the writing state, so it has to change
    // identity to re-render the card (writing sessions therefore re-render the card on
    // every page render, as before). See useEventCallback's ⚠️. The card's gesture
    // handlers are no longer among these props: they live on the study area
    // (cardGestureSurface, below).

    // The header's pencil (TowerStudyHeader `onCustomize`) — opens the fie on the front card. Ignored while the
    // card is flying (nothing safe to edit). See revealAnswer above for the flip-first wait.
    const handleCustomizeCard = useEventCallback(() => {
        if (isAnimating || editMode || !currentEntry) return;
        const open = () => enterEdit(() => cardRef.current ? measureDefaultTextCenters(cardRef.current) : null);
        // A second press mid-flip: `isFlipped` is already true but the card is still edge-on,
        // so leave it to the open already waiting.
        if (pendingCustomizeRef.current !== null && isFlipped) return;
        if (isFlipped) { open(); return; }
        // Question face up: start the flip, and open once it lands.
        revealAnswer();
        if (pendingCustomizeRef.current !== null) window.clearTimeout(pendingCustomizeRef.current);
        const entryId = currentEntry.id;
        pendingCustomizeRef.current = window.setTimeout(() => {
            pendingCustomizeRef.current = null;
            if (currentEntryIdRef.current === entryId) open();
        }, TOWER_CARD_FLIP_MS);
    });

    // ── The card gesture surface (useCardGestureSurface, docs/FLP_CARD_GESTURES.md) ──
    // The whole study area takes the front card's tap and drag, not only the card. A press
    // off the card counts only while nothing else owns the stack: no break card or
    // out-of-ready-cards card on top, no sheet open, the stack not covered or parked, and a
    // front card actually drawn (not hidden for the last card's return or a vacated front).
    const stackLive = !parked
        && !tower.cardsCovered
        && (gameBreak.stackHold === null || gameBreak.stackHold === "due")
        && !readyOutUp
        && !frontVacated
        && !flyOut?.returnsAlone
        && !isEicOpen
        && !!currentEntry;
    // Pulling the cards down brings the study group's chat up, and pulling the chat down brings
    // the cards back. Not mid-fly-out: the flying card is part of the stack that would slide.
    const cardsPull = useCardsPullDown({
        slotRef: cardSlotRef,
        chatRef: chatPanelRef,
        enabled: inStudyGroup && !editMode && (chatOpen || (stackLive && !isAnimating)),
        open: chatOpen,
        onOpenChange: setChatWanted,
        cancelCardPress: writingMode ? writing.cancelPress : cancelDragPress,
        setDeckHidden: tower.setDeckHidden,
    });
    const cardGestureSurface = useCardGestureSurface({
        surfaceRef: contentAreaRef,
        frontCardRef: cardRef,
        editMode,
        outsideLive: stackLive,
        cardsAway: chatOpen,
        pull: cardsPull,
        // Dispatches to the writing hook's or the drag hook's handlers per world.
        handlers: writingMode ? writing.swipeHandlers : handlers,
        // The writing card's tap (submit on the front, send off on the graded back). Not
        // during a fly-out: the front slot's old onClick had the same gate.
        onTap: writingMode && !isAnimating ? writing.handleCardClick : undefined,
    });
    // Lock body scroll while this page is mounted so wheel/touch events that
    // bubble past the EIC sheet can't shift the iPhone frame.
    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previous; };
    }, []);

    // Reset EIC state when a new card loads — close the panel and drop all tabs.
    useEffect(() => {
        setIsEicOpen(false);
        eip.clear();
    // eip.clear is stable but its identity changes when tabs change; we only
    // want to react to card changes, not tab changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [frontCardId]);

    // The break's card reached the top of the stack: it has no word, so More Info has
    // nothing to act on.
    const breakCardOnTop = gameBreak.phase === "title";
    useLayoutEffect(() => {
        if (breakCardOnTop && contentAreaRef.current) void playBreakAway(contentAreaRef.current);
    }, [breakCardOnTop]);

    // The break gave the flp back. After a game the next card rises in with the tools; after
    // Skip / undo the stack never left, so only the tools return. A LAYOUT effect, on the
    // commit that re-shows the stack, so the slot is already below the frame on the first
    // painted frame (gameBreak/breakMotion.ts).
    useLayoutEffect(() => {
        if (gameBreak.returnNonce === 0 || !contentAreaRef.current) return;
        const playReturn = gameBreak.returnMotion === "full" ? playBreakReturn : playBreakToolsReturn;
        void playReturn(contentAreaRef.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gameBreak.returnNonce]);

    // Memoized for FlashCardSection's memo: it only changes with the plan or the buttons.
    const { planned: plannedBreak, results: breakResults, playPending: breakPlayPending, play: playBreak, beginLeave: leaveBreak } = gameBreak;
    // The results card has settled (no longer shrinking under the circle): its confetti cue.
    const breakCardLanded = gameBreak.phase === "results";
    const breakCard = useMemo(
        () => (breakResults && plannedBreak ? (
            // The plan outlives the run (it clears on leave), so the results card can still
            // name its game (FLP_GAME_BREAKS.md § 5b).
            <GameBreakResultCard
                game={plannedBreak.candidate.game}
                results={breakResults}
                landed={breakCardLanded}
                milestone={cardsSeen.breakMilestone}
            />
        ) : plannedBreak ? (
            <GameBreakCard
                candidate={plannedBreak.candidate}
                onSkip={leaveBreak}
                onPlay={playBreak}
                playPending={breakPlayPending}
            />
        ) : null),
        [breakResults, breakCardLanded, cardsSeen.breakMilestone, plannedBreak?.candidate, leaveBreak, playBreak, breakPlayPending], // eslint-disable-line react-hooks/exhaustive-deps
    );

    // Phone-frame sizing comes from MobileDemoFrame via Layout.tsx

    // The whole-page spinner is for a deal with nothing to show yet. The lend re-deal keeps
    // the page up: its card stack shows the pending out-of-ready-cards card meanwhile.
    if (loading && !readyOutUp) {
        return (
            <Box
                className="flashcards-learn__loading-wrapper"
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: isMobile ? "100vw" : "100%",
                    height: "100vh",
                    // Over the Deck Tower the sky shows through.
                    backgroundColor: "transparent",
                }}
            >
                {/* PawnLoader portals to the phone frame, so it would escape a parked layer's
                    clip and show over the tower: only the studied session, and only once the
                    count card is off its deck — while the card is covered (preparing, diving,
                    climbing) the Deck Tower's own loader speaks for the wait instead
                    (DeckTowerPage → `loadingLabel`, docs/DECK_TOWER.md § "Loading feedback"). */}
                {!parked && !tower.cardsCovered && <PawnLoader label="Loading your cards" />}
            </Box>
        );
    }

    if (error) {
        return (
            <Box
                className="flashcards-learn__error-wrapper"
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: isMobile ? "100vw" : "100%",
                    height: "100vh",
                    // Over the Deck Tower the sky shows through.
                    backgroundColor: "transparent",
                }}
            >
                <Typography color="error">{error}</Typography>
            </Box>
        );
    }

    return (
        <>
            {/* No arrival notice for lent cards: the out-of-ready-cards card in the stack
                announces them (§ "Running out of ready cards"; it replaced the generic
                ProvisionalCardsNotice here on 2026-11-11). */}
            {/* End-of-session offer. Unlike a game, flp has no scoreboard to attach
                this to — a session ends when the learner LEAVES — so the back arrow
                queues it (see `handleBack`) and it opens on the tower once the climb-out
                lands, rendered by this (now parked) session through the frame portal.
                It lists every lent card the learner actually REVIEWED, snapshot at the
                tap — the loop holds ~10 at a time, so the dealt set would over-ask. Not
                minimizable: the session is gone, so a corner puck would sit over nothing.
                No loader while its lookup runs (the learner is not waiting on it); an
                empty or failed lookup simply never shows. */}
            <ProvisionalSortOffer
                open={exitOfferOpen}
                words={exitOfferWords}
                language={(user?.selectedLanguage ?? "zh") as Language}
                onDismiss={closeExitOffer}
                // flp's own sheets live in the 1200s at frame level; stay above them.
                zIndex={1400}
                onNothingToOffer={closeExitOffer}
            />
            {/* The study group, above the card and behind the header (docs/STUDY_GROUPS.md).
                Testers only: its members are fake until the room server is built. */}
            {testingFeatures && !parked && (
                <StudyGroupArea
                    cardFrameRef={cardFrameElRef}
                    visible={!tower.cardsCovered && !editMode && !gameBreak.areaMounted}
                    chatOpen={chatOpen}
                />
            )}
            {/* Parked: the Deck Tower's own header is up (one PageHeader at a time). The
                header's buttons are not drawn while a game break is up (its title card,
                the game, its result card); Skip is the title card's way back. In edit mode the back
                arrow first cancels the edit (discarding the draft, unpausing minute points). */}
            {!parked && (
                <TowerStudyHeader
                    lastMarkUndoSnapshot={breakLocksUndo || chatOpen ? null : lastMarkUndoSnapshot}
                    onUndo={handleUndoLastMark}
                    // Not in the writing world: its face is not the word layout the fie edits.
                    onCustomize={writingMode ? undefined : handleCustomizeCard}
                    customizeDisabled={cardActionsDisabled || chatOpen}
                    editMode={editMode}
                    // The break's area draws its own header row, flame included, from the grow
                    // on (GameBreakChrome): step aside so only one minute-points tick runs.
                    hidden={gameBreak.areaMounted}
                    // The break's title and result cards are not words: no pencil, undo or chip.
                    buttonsHidden={breakUp}
                />
            )}
            <ContentArea
                ref={contentAreaRef}
                className="mobile-demo-content"
                // The card gesture surface: a tap anywhere here flips the front card and a
                // drag anywhere here swipes it (useCardGestureSurface, above).
                onTouchStart={cardGestureSurface.onTouchStart}
                onTouchEnd={cardGestureSurface.onTouchEnd}
                onMouseDown={cardGestureSurface.onMouseDown}
                onClick={cardGestureSurface.onClick}
                // While the icon editor is open (advanced mode, an icon selected), a tap on
                // the white space OUTSIDE the card canvas and the edit toolbar deselects the
                // active icon — mirroring the empty-canvas deselect (CardIconCanvas). Taps
                // landing inside the canvas are left alone (it handles its own deselect), and
                // taps on the toolbar/menus are ignored so adjusting controls keeps the
                // selection. See docs/CARD_ICON_LAYOUT.md.
                //
                // The toolbar's dropdowns (align / shift / snap / order / contrast) are MUI
                // Menu/Popover PORTALED to <body>, so their cells are NOT DOM-descendants of
                // `.card-edit-toolbar`. But React synthetic events bubble through the React
                // tree, not the DOM tree, so a press on a menu cell still fires THIS handler —
                // and `closest(".card-edit-toolbar")` misses it, deselecting before the cell's
                // onClick runs (turning align / shift into no-ops). So also exempt presses
                // inside any open dropdown via its own portaled class.
                onPointerDown={(e) => {
                    if (!(editMode && advMode) || (selectedIcon === null && selectedText === null)) return;
                    const el = e.target as HTMLElement;
                    if (
                        !el.closest(".card-icon-canvas") &&
                        !el.closest(".card-edit-toolbar") &&
                        !el.closest(TOOLBAR_DROPDOWN_SELECTOR)
                    ) {
                        selectTarget(null);
                    }
                }}
            >
                {/* The Customize panel — the eip-style white sheet that drops down over the
                    header (CardEditPanel portals it to the frame) and hosts the edit toolbar.
                    It takes no flow height; useToolbarInset moves the card only if the panel
                    actually reaches it (docs/CARD_ICON_LAYOUT.md § "The Customize panel"). */}
                <CardEditPanel open={editMode} ref={toolbarRef}>
                    <CardEditToolbar
                        advMode={advMode}
                        count={advDraft.length}
                        layout={advDraft}
                        hasSelection={selectedIcon !== null || selectedText !== null}
                        selectionKind={selectedText !== null ? "text" : selectedIcon !== null ? "icon" : null}
                        canUndo={advHistory.length > 0}
                        canRedo={advFuture.length > 0}
                        onChangeIcon={() => setIconSearchOpen(true)}
                        onAddIcon={() => setIconSearchOpen(true)}
                        onToggleAdv={toggleAdv}
                        // USE mode (migration 210): the third, adv-exclusive mode + its tray.
                        useMode={useMode}
                        onToggleUse={toggleUse}
                        designTray={useModeAvailable ? designTray : null}
                        canSave={canSave}
                        onUndo={undoAdv}
                        onRedo={redoAdv}
                        onDeleteSelected={handleDeleteSelected}
                        onDuplicate={handleDuplicateSelected}
                        onAlign={handleAlign}
                        onMirror={handleMirror}
                        onToggleLock={handleToggleLock}
                        selectedLocked={selectedLocked}
                        onReorder={handleReorder}
                        onReorderStart={pushAdvHistory}
                        onToggleLockAt={handleToggleLockAt}
                        // The order list selects an icon — route through selectTarget so it
                        // also clears any text-block selection (mutual exclusion).
                        onSelectIcon={(i) => selectTarget({ kind: "icon", index: i })}
                        selectedIndex={selectedIcon}
                        snapMove={snapMove}
                        snapRotate={snapRotate}
                        snapResize={snapResize}
                        onToggleSnapMove={handleToggleSnapMove}
                        onToggleSnapRotate={handleToggleSnapRotate}
                        onToggleSnapResize={handleToggleSnapResize}
                        onNudgeMove={handleNudgeMove}
                        onRotateStep={handleRotateStep}
                        onResizeStep={handleResizeStep}
                        foreignLabel={currentEntry?.entryKey ?? ""}
                        englishLabel={currentEntry ? resolveDisplayDefinition(currentEntry) : ""}
                        textForeign={textForeign}
                        textEnglish={textEnglish}
                        onSetTextForeign={setTextForeign}
                        onSetTextEnglish={setTextEnglish}
                        cardColor={cardColor}
                        onSetCardColor={setCardColor}
                        canReset={canReset}
                        onReset={() => setResetConfirmOpen(true)}
                        onSave={handleSaveLayout}
                        onCancel={exitEdit}
                        saving={savingLayout}
                    />
                </CardEditPanel>
                {/* Flashcard fills the rest of the ContentArea. The EIC sheet overlays
                    at the bottom rather than stacking above the flashcard. */}
                <FlashCardSection
                    slotRef={cardSlotRef}
                    // The stack is the tower's top card (FlpTowerHost).
                    cardsCovered={tower.cardsCovered}
                    cardFrameRef={setCardFrame}
                    pad={cardSlotPad}
                    currentEntry={editingCurrentEntry}
                    // The break's card holds the back position: no word card sits there.
                    nextEntry={gameBreak.stackHold ? null : displayNextEntry}
                    // Two behind the front, so a fast learner never sees an empty frame
                    // behind the card during a fly-out. Held out during a break like nextEntry.
                    deepEntry={gameBreak.stackHold ? null : deepEntry}
                    gameBreak={gameBreak.stackHold}
                    breakCard={breakCard}
                    onBreakCardGone={gameBreak.finishLeave}
                    onBreakCardSwiped={leaveBreak}
                    activeFrontSlot={activeFrontSlot}
                    flyOut={flyOut}
                    frontVacated={frontVacated}
                    cardRef={cardRef}
                    dragPosition={dragPosition}
                    isFlipped={isFlipped}
                    isAnimating={isAnimating}
                    // The out-of-ready-cards card on top (`pending` wears `readyOutLook`), and
                    // the same card behind the loop's last card.
                    readyOutCard={readyOut}
                    readyOutLook={readyOutLook}
                    readyOutBacking={readyOutBacking}
                    readyOutAnother={readyOutAnother}
                    readyOutLend={readyOutLend}
                    onReadyOutCardGone={onReadyOutCardGone}
                    milestoneBurst={cardsSeen.stackMilestone}
                    showPinyinColor={showPinyinColor}
                    readingMode={readingMode}
                    sideOneLanguage={currentSideOneLanguage}
                    nextSideOneLanguage={nextSideOneLanguage}
                    deepSideOneLanguage={deepSideOneLanguage}
                    showSwipeHint={showSwipeHint}
                    showTapToFlipHint={showTapToFlipHint}
                    // The writing card wiggles on the writing hook's nonce (a submit tap
                    // with an empty cell) rather than the swipe tutorial's.
                    shakeNonce={writingMode ? writing.shakeNonce : shakeNonce}
                    // No gesture handlers: the card's tap and drag are taken by the whole
                    // study area (ContentArea → cardGestureSurface).
                    writingFace={writingMode ? writing.renderFace : undefined}
                    // Only while a writing card is the one on top: not over a break's card or
                    // the out-of-ready-cards card.
                    belowCard={(gameBreak.stackHold === null || gameBreak.stackHold === "due") && !readyOut ? writing.prompt : null}
                    onSpeak={tts.speak}
                    speakingKey={tts.speakingKey}
                    // Persist the learner's definition-cluster sense pick per account (migration 99).
                    onPersistSense={persistSelectedSense}
                    // Gesture canvas only in advanced mode; basic mode renders the draft
                    // through the static icon layer (via editingCurrentEntry above).
                    editCanvas={editMode && advMode ? (
                        <CardIconCanvas
                            layout={advDraft}
                            onChange={setAdvDraftBoth}
                            selectedIcon={selectedIcon}
                            selectedText={selectedText}
                            onSelectTarget={selectTarget}
                            onInteractionStart={pushAdvHistory}
                            snap={{ move: snapMove, rotate: snapRotate, resize: snapResize }}
                            // Movable text (migration 91): the live draft + the two real text
                            // nodes (built from the live-colored editingCurrentEntry). The foreign
                            // block renders the SAME speaker button the flp back face shows
                            // (onSpeak), so the learner previews WHERE that button will sit
                            // relative to the moved text. It's inert here
                            // (the text-content wrapper is pointerEvents:none) — pure preview chrome.
                            textLayout={textDraft}
                            onTextChange={setTextDraftBoth}
                            foreignNode={editingCurrentEntry ? (
                                <ChineseBlock
                                    entry={editingCurrentEntry}
                                    // Previews the answer face, which always shows pinyin.
                                    showPinyin
                                    showPinyinColor={showPinyinColor}
                                    onSpeak={tts.speak}
                                    speakingKey={tts.speakingKey}
                                    // In-flow so the buttons are part of the block's box — the
                                    // selection outline + on-card clamp include them.
                                    inlineActions
                                    // Same sense the preview's EnglishBlock below resolves, so the
                                    // previewed pinyin matches the live card's (migration 99).
                                    selectedSenseIndex={resolveSelectedSenseIndex(editingCurrentEntry)}
                                />
                            ) : null}
                            englishNode={editingCurrentEntry ? (
                                // Mirror the live card's currently-shown sense in the movable-text
                                // preview. CardFace owns the live index, but it stays in lockstep with
                                // the entry's persisted/override `selectedSense`, so we resolve the same
                                // display index from editingCurrentEntry (migration 99).
                                <EnglishBlock
                                    entry={editingCurrentEntry}
                                    selectedSenseIndex={resolveSelectedSenseIndex(editingCurrentEntry)}
                                />
                            ) : null}
                        />
                    ) : undefined}
                    // Shrink the card slot from the top by however much the advanced toolbar
                    // intrudes (0 when it clears) — see useToolbarInset.
                    toolbarInset={toolbarInset}
                />
                {writing.overlays}
                {/* The study group's chat box, in the cards' place while they are pulled away,
                    and the reaction button, the exit plate's twin (docs/STUDY_GROUPS.md § 5). */}
                {inStudyGroup && (
                    <>
                        <StudyGroupChat panelRef={chatPanelRef} open={chatOpen} cardFrameRef={cardFrameElRef} onSend={sendGroupChat} />
                        <StudyGroupReactionButton
                            hidden={tower.cardsCovered || editMode || gameBreak.areaMounted || pawnPresence === "speaking"}
                            left={reactionBesidePawn ? REACTION_BESIDE_PAWN_PX : undefined}
                        />
                    </>
                )}
                {/* THE HINT PAWN — the study helper in the bottom-left corner, which speaks
                    the front card's hint (docs/HINT_PAWN.md). Mounted in every world; it
                    arrives only once a hint is due (writing: used-in words; main and reading:
                    a wrong-streak tip; any world: the deck-review line on a review-heavy
                    dive's first card), so a session with no hint-worthy card never shows it.
                    After FlashCardSection in the DOM so it paints above the card stack;
                    before the eip so the sheet still covers it. */}
                {hintPawnEnabled && (
                    <HintPawn
                        world={flpWorld}
                        // Over the break's title card the pawn stays but has nothing to say:
                        // the card its hint described is covered.
                        hint={gameBreak.phase === "title" ? null : pawnHint}
                        // Seen only once the card is: not under the tower's count card or the
                        // icon editor.
                        unseen={tower.cardsCovered || editMode}
                        // Play on the break's card (from the tap, before the prefetch settles)
                        // until the cards return: thrown off left, slides back in after. Skip
                        // on the title card never sends it away.
                        // The chat likewise: its hint is about a card that is off the screen.
                        away={chatOpen || (gameBreak.phase === "title" && gameBreak.playPending) || PAWN_AWAY_PHASES.has(gameBreak.phase)}
                        onPresenceChange={setPawnPresence}
                        parked={parked}
                        // Its bubble is clipped to the space below the card (over the pill).
                        contentRef={contentAreaRef}
                        cardFrameRef={cardFrameElRef}
                    />
                )}
                {/* Centered pill button — ghosted before flip, full opacity after. While
                    the icon editor is open it stays DRAWN but greyed + inert (isDisabled);
                    it stays visible below the card in advanced mode too — the slot's bottom
                    pad reserves its band, so the card never reaches it.

                    Still TAPPABLE before the flip (only `isDisabled` swallows taps), because
                    a tap in that state is how the learner gets the "flip it first" tooltip
                    below — the pill has to be able to explain itself.

                    The writing flp has it too, but NOT gated on the flip (`moreInfoReady`,
                    owner 2026-12-20): it opens on the question face as well, so the learner
                    can study the word (characters included) before writing it.

                    While the study group's chat has the cards' place it is the way back to
                    them instead, the tap twin of dragging the box down. */}
                <Tooltip
                    open={showFlipHint}
                    title="Flip the card first to see extra info."
                    placement="top"
                    arrow
                >
                    {/* Presses on pointerdown via the app-wide keycap delegate (tower plate
                        skin only; held at least KEYCAP_MIN_HELD_MS). When the tap opens the
                        eip, the open is deferred past the next paint (afterNextPaint) — the
                        eip's mount blocks a frame, which used to swallow the press. */}
                    <MoreInfoPill
                        ref={moreInfoPillRef}
                        className="mobile-demo-more-info-pill"
                        isFlipped={moreInfoReady || chatOpen}
                        isDisabled={!chatOpen && (editMode || cardActionsDisabled)}
                        plate={tower.plateTones}
                        onClick={() => {
                            if (chatOpen) setChatWanted(false);
                            else if (moreInfoReady && !editMode) afterNextPaint(handleMoreInfoClick);
                            else handleMoreInfoClick();
                        }}
                        aria-disabled={!chatOpen && (editMode || cardActionsDisabled)}
                        aria-label={chatOpen ? "Back to the cards" : "Open extra info"}
                        // Makes room for the reaction button beside the hint pawn.
                        style={reactionBesidePawn ? { left: `calc(50% + ${MORE_INFO_SHIFT_PX}px)` } : undefined}
                    >
                        {chatOpen ? (
                            // As tall as the arrow's line, so the pill keeps its height.
                            <StyleIcon className="mobile-demo-more-info-pill__cards-icon" sx={{ fontSize: SIZE.bodyLg, my: "-1px", color: theme.palette.flashcard.onSurface }} />
                        ) : (
                            <Typography sx={{ fontSize: SIZE.body, color: theme.palette.flashcard.onSurface, lineHeight: 1, transform: "translateY(-1px)" }}>↑</Typography>
                        )}
                        <Typography sx={{ fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, color: theme.palette.flashcard.onSurface, letterSpacing: TRACKING.wide, fontFamily: TOWER_STUDY_FONT }}>{chatOpen ? "Back" : "More Info"}</Typography>
                    </MoreInfoPill>
                </Tooltip>
                {/* The way out (owner 2026-12-13: replaces the header's back arrow): the
                    shared gold corner plate, ONE-SIDED (`walls="down"`: the study camera
                    looks straight down), bottom-right, on the screen's bottom (flp is
                    footerless). Same exit as before (`handleBack` — the climb, with the
                    lent-card sort offer). Hidden while a game break's area is up: the
                    break's own header row draws its back arrow (GameBreakChrome). */}
                <FloatingCornerPlate
                    className="mobile-demo-back-plate"
                    walls="down"
                    // An EXIT sign — a door with an arrow leaving it (`logout`): it says "leave
                    // the session", not "the last page" (a back/up arrow read that way, and a
                    // dive into the tower is not a page). Owner 2026-12-13, after arrow_back,
                    // keyboard_double_arrow_up and td's `stacks` (which did not read as an exit).
                    icon="logout"
                    label="Back to the tower"
                    onTap={handleBack}
                    hidden={gameBreak.areaMounted}
                />
                {/* Modal EIC sheet — only mounted when open to reset animation on reopen.
                    Tapping a breakdown/used-in row inside the panel pushes a tab onto
                    the entry-tab strip above the grabber instead of stacking another
                    panel. Scrim/drag-dismiss closes the panel and clears every tab. */}
                {isEicOpen && (() => {
                    // The active tab owns the panel's entry/breakdown/sub-tab. openEicSheet
                    // always seeds a root tab before this renders, so activeTab is present;
                    // the currentEntry/breakdownItems fallbacks are a paint-safety net only.
                    const active = eip.activeTab;
                    const panelEntry = active?.entry ?? displayCurrentEntry;
                    const panelBreakdown = active?.breakdownItems ?? breakdownItems;
                    const panelSubTab = active?.selectedSubTab ?? 0;
                    // The panel's live sense pick. Seeded per entry tab from the entry's
                    // persisted `selectedSense`, so it agrees with the flashcard face on open.
                    const panelSenseIndex = active?.selectedSenseIndex ?? 0;
                    return (
                        <InfoCardSection
                            currentEntry={panelEntry}
                            selectedTab={panelSubTab}
                            onTabChange={eip.setActiveSubTab}
                            breakdownItems={panelBreakdown}
                            showPinyinColor={showPinyinColor}
                            isFlipped={isFlipped}
                            onClose={closeEip}
                            onBreakdownItemClick={(item) => eip.openForEntryKey(item.character)}
                            onUsedInItemClick={(item) => eip.openForEntryKey(item.entryKey)}
                            onExampleSegmentClick={(segment) => eip.openForEntryKey(segment)}
                            depth={0}
                            onSpeak={tts.speak}
                            onSpeakSentence={tts.speakSentence}
                            speakingKey={tts.speakingKey}
                            // Display-only in the eip (its header underlines this sense); the
                            // pick is made on the card face and arrives via syncEntry.
                            selectedSenseIndex={panelSenseIndex}
                            entryTabId={eip.activeTab?.id}
                            entryTabIndex={eip.activeIndex}
                            tabStrip={
                                <EipTabStrip
                                    tabs={eip.tabs}
                                    activeIndex={eip.activeIndex}
                                    onSelect={eip.popTo}
                                    showCrumbs={eip.trailShown}
                                />
                            }
                            // Escape pops the SHOWING WORD off the breadcrumb trail
                            // (back one crumb). `pop` returns true when that was the root,
                            // and returning false from here is how SheetPanel is told to
                            // play its dismiss — the panel then unmounts through `onClose`
                            // (closeEip) at the end of the animation rather than instantly.
                            onCloseX={() => {
                                // The ROOT is not popped — it returns false and lets SheetPanel
                                // play the dismiss, and the host's onClose clears the trail
                                // once the sheet is gone. Popping the root here
                                // instead would empty the panel's body for the whole 220ms
                                // slide-out, so the sheet would leave showing nothing.
                                if (eip.tabs.length <= 1) return false;
                                eip.pop();
                                return true;
                            }}
                            // A study surface: the panel covers the page header, so it
                            // carries the minute-points flame itself.
                            // Swiping right past Definitions = back one crumb (the same pop as a tap on the
                            // previous crumb, so that word reopens on its remembered sub-tab). Off at the
                            // root: nothing sits below it, so that edge keeps its rubber-band.
                            onSwipeBack={eip.activeIndex > 0 ? () => eip.popTo(eip.activeIndex - 1) : undefined}
                            showMinutePoints
                            learning={eipAddKeyShown ? eipLearning : undefined}
                        />
                    );
                })()}
                {/* THE GAME BREAK, once Play is tapped (until then it is a card in the
                    stack). It portals to the phone frame, over the flp header and the
                    footer, so its own back arrow is the way out. docs/FLP_GAME_BREAKS.md § 2. */}
                {gameBreak.areaMounted && (
                    <GameBreakArea gameBreak={gameBreak} onCardCleared={onBreakCardCleared} loaderAllowed={loaderAllowed} />
                )}
                {/* Play tapped, the break's board still coming (useGameBreak → playPending,
                    which gives up after PLAY_WAIT_TIMEOUT_MS and re-enables Play). */}
                {loaderAllowed && gameBreak.phase === "title" && breakPlayPending && (
                    <PawnLoader label="Loading the game" />
                )}
                {/* A breakdown / used-in / example word tapped in the eip: its lookup is in
                    flight (useEipTabs → drillPending). A failed lookup stays silent. */}
                {loaderAllowed && isEicOpen && eip.drillPending && <PawnLoader label="Looking up the word" />}
            </ContentArea>

            {/* Add-icon search dialog (download-on-select). docs/CARD_ICON_LAYOUT.md */}
            <IconPickerDialog
                open={iconSearchOpen}
                onClose={() => setIconSearchOpen(false)}
                title={advMode ? "Add an icon" : "Change icon"}
                onPick={handlePickIcon}
                // Seed the search with the user's last-typed query if they've searched
                // this edit session (remembered across opens); otherwise the card's English
                // meaning (parsed via the shared iconSearchTerm: stripParentheses to match
                // the card display, then the "to " / "to be " infinitive strips).
                initialTerm={lastIconQuery ?? iconSearchTerm(displayCurrentEntry ? resolveDisplayDefinition(displayCurrentEntry) : null)}
                onTermChange={setLastIconQuery}
                // Render the warmed default-query results instantly on open (when they
                // belong to THIS card); typing a new term reverts to a live search.
                prefetched={pickerPrefetched}
            />

            {/* Reset-to-default confirmation. */}
            <Dialog
                className="card-icon-reset-dialog"
                open={resetConfirmOpen}
                onClose={() => !savingLayout && setResetConfirmOpen(false)}
            >
                <DialogTitle>Reset to default icon?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        This removes your custom icon arrangement for this card and restores the
                        default icon. This can't be undone.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setResetConfirmOpen(false)} disabled={savingLayout}>
                        Cancel
                    </Button>
                    <Button onClick={handleResetConfirmed} color="error" disabled={savingLayout}>
                        Reset
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

export default FlashcardsLearnPage;
