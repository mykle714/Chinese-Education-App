import { useRef, useState } from 'react';
import { Box, Button, ButtonBase, Typography, Switch, useMediaQuery } from '@mui/material';
import { keyframes } from '@mui/system';
import Icon from '../../components/Icon';
import { SettingsSection, OptionRow, OptionTileGrid, OptionTile, SwitchRow } from '../../components/primitives';
import { AboutYouSections } from './AboutYouSections';
import { useAuth } from '../../AuthContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import type { Language } from '../../types';
import AccountSecurityBody from '../account/AccountSecurityBody';
import BlockedAccountsBody from '../../features/follows/BlockedAccountsBody';
import { NARRATION_VOICE_ORDER, type NarrationVoice } from '../../hooks/useTTSSettings';
import { useTTS } from '../../hooks/useTTS';
import { useFlashcardLearnSettings } from '../../hooks/useFlashcardLearnSettings';
import { useWeatherEffectsSetting, type WeatherEnableError } from '../../hooks/useWeatherEffectsSetting';
import { setHintPawnEnabled, useHintPawnEnabled } from '../../hooks/useHintPawnSetting';
import { useTestingFeatures } from '../../hooks/useTestingFeatures';
import { useSoftIntroOverride } from '../../softIntro/useSoftIntro';
import type { SoftIntroOverride } from '../../softIntro/softIntroStorage';
import { COLORS } from '../../theme/colors';
import { FONTS } from '../../theme/fonts';

/** The Soft introductions section's three choices (docs/SOFT_INTRODUCTION.md § 5). */
const SOFT_INTRO_OVERRIDE_OPTIONS: { value: SoftIntroOverride; title: string; subtitle: string }[] = [
    { value: 'auto', title: 'Auto', subtitle: 'Your real progress on this device decides each one.' },
    { value: 'intro', title: 'Force intro', subtitle: 'Every one shows its first-time style (labels, captions).' },
    { value: 'graduated', title: 'Force graduated', subtitle: 'Every one shows its quiet, learned style.' },
];

// The voice picker: two side-by-side tiles. Two options because there are two voices per
// language, not three — see `NarrationVoice`. Titles are the plain gendered word: it is what the
// learner hears, and any attempt to name the provider voice ("Wavenet A") describes nothing they
// can judge. Title only (2026-12-14): the tapped sample does the explaining.
const NARRATION_VOICE_COPY: Record<NarrationVoice, { title: string }> = {
    female: { title: 'Female' },
    male: { title: 'Male' },
};

const NARRATION_VOICE_OPTIONS = NARRATION_VOICE_ORDER.map((value) => ({ value, ...NARRATION_VOICE_COPY[value] }));

/**
 * What a voice sample says, per study language.
 *
 * A greeting rather than a word from the learner's deck: it is short (one synthesis, ~0.4 s),
 * it is the same phrase every time so two voices can be compared on identical audio, and it
 * needs no vocabulary the learner may not have met. The Chinese sample carries its pinyin for
 * the same reason every other narration call does — the SSML <phoneme> hint is what stops the
 * provider guessing a reading (docs/AUDIO_PLAYBACK.md § 3).
 */
const VOICE_SAMPLE: Record<Language, { text: string; pronunciation?: string }> = {
    zh: { text: '你好', pronunciation: 'nǐ hǎo' },
    es: { text: 'Hola' },
};

/**
 * SettingsBody — the Settings surface with no page shell or scroller, shown by the
 * `/settings` LeafPage (SettingsPage) and the AccountSheet's Settings tab. Artboard 11 of
 * the shelf redesign (docs/SHELF_REDESIGN.md entry 11).
 *
 * The READ-heavy half of settings: about you, narration voice, display, Log Out (moved here
 * from the AccountSheet's General tab 2026-12-14), and two chevron rows that slide a view in
 * place: Blocked accounts (BlockedAccountsBody, the follow system's block list — docs/FOLLOW_FEATURE.md)
 * and Account & security (AccountSecurityBody, artboard 11b) — the password form and the
 * danger zone.
 *
 * Everything here is a `SettingsSection` (`.set`) holding `OptionRow`s (`.opt`) and
 * `SwitchRow`s (`.sw`). It replaced a 675-line stack of MUI `Paper` + `CardContent` +
 * `FormControl` + `RadioGroup` + full-width `Card` option tiles.
 *
 * ⚠️ NO `Container`, NO page padding. `.set`'s own `14px 18px 0` margin is the gutter;
 * the old `<Container maxWidth="sm" sx={{ py: 4 }}>` would double it.
 *
 * Removed 2026-12-14 (one option each, or editable elsewhere):
 *   • Color theme — Light is the only supported theme (Dark was never re-derived, D4), so
 *     ThemeContext's `availableThemes` lists Light alone and a saved 'dark' falls back.
 *   • Learning language — Chinese is the only language offered while Spanish is paused.
 *     ⚠️ This was the ONLY client surface that called `updateLanguage`; an account
 *     already on 'es' has no way back to 'zh' in the UI.
 *   • Narration mode — the `AudioModeChip` in every audio-bearing header (PageHeader,
 *     TowerStudyHeader, the games, Reader, CYOA, acp) sets it in place.
 *
 * Depended on by: SettingsPage, AccountSheet, docs/SHELF_REDESIGN.md entry 11,
 * docs/LEAF_NODE_PAGES.md, docs/UX_AND_NAVIGATION.md, docs/EXAMPLE_SENTENCES.md (the
 * word-spacing toggle), docs/FEATURE_TESTING.md (the testing-features switch).
 */

/**
 * The weather row's subtitle: its description, or why switching it on did not stick.
 * Location stays as precise as the Arena's (a ~5 km cell, cut down on the device).
 */
const WEATHER_SUBTITLE: Record<WeatherEnableError | 'none', string> = {
    none: 'Shows your local rain, snow and fog on the Deck Tower sky. Uses your approximate location (about 5 km).',
    'location-declined': 'Location access is needed for local weather. Allow it in your browser settings and try again.',
    failed: "Couldn't turn on weather right now. Please try again.",
};

interface SettingsBodyProps {
    /**
     * Runs after the learner confirms Log Out and before `logout()`. The AccountSheet passes
     * its `onClose`, which tears the sheet down at once (no dismiss animation): the host page
     * is about to lose its signed-in state, so there is nothing to slide back to. The
     * `/settings` page passes nothing; ProtectedRoute moves it off the route on sign-out.
     */
    onBeforeLogout?: () => void;
    /**
     * The view to open on. The AccountSheet passes 'account' for a GUEST (docs/GUEST_MODE.md),
     * so tapping the avatar lands on finishing the account; everyone else opens on the list.
     */
    initialView?: 'main' | 'account';
}

// ── The in-place drill-ins: Account & security, Blocked accounts ────────────────────────
// Tapping either chevron row SLIDES its body in where the settings list was, inside
// whichever scroller hosts this body (the AccountSheet's Settings pane, under its tabs; or the
// /settings page) — it does not navigate. A "‹ Back" row at the top of it slides back.
// Same motion as the Follow tab's in-place views (FollowBody → VIEW_SLIDE_MS / slideInFrom*),
// duplicated rather than imported because FollowBody keeps those module-private.
type SettingsView = 'main' | 'account' | 'blocked';
const VIEW_SLIDE_MS = 280;
const VIEW_SLIDE_EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const slideInFromRight = keyframes`from { transform: translateX(100%); } to { transform: translateX(0); }`;
const slideInFromLeft = keyframes`from { transform: translateX(-100%); } to { transform: translateX(0); }`;

/**
 * Scroll the nearest vertically-scrolling ancestor of `el` to its top, so a swapped-in view
 * starts at its first line rather than at the old view's scroll depth. A walk rather than
 * `scrollIntoView`, which would also scroll the AccountSheet's overflow-hidden tab clip
 * sideways and knock its pane track off its resting transform.
 */
function scrollHostToTop(el: HTMLElement | null) {
    for (let node = el?.parentElement ?? null; node; node = node.parentElement) {
        const overflowY = getComputedStyle(node).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') {
            node.scrollTop = 0;
            return;
        }
    }
}

/**
 * A `.set` collapsed to one tappable row — what the artboard draws for a section whose only
 * job is to open another view (Account & security, Blocked accounts). Opens the view in
 * place (SettingsBody → showView); it does not navigate.
 */
function SettingsDrillInRow({ className, icon, label, onClick }: {
    className: string;
    icon: string;
    label: string;
    onClick: () => void;
}) {
    return (
        <Box
            component="button"
            type="button"
            className={`settings-page__drill-in-row ${className}`}
            onClick={onClick}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                width: 'calc(100% - 36px)',
                margin: '14px 18px 0',
                padding: '15px 16px',
                borderRadius: '18px',
                backgroundColor: COLORS.white,
                border: `1px solid ${COLORS.rowBorder}`,
                cursor: 'pointer',
                textAlign: 'left',
            }}
        >
            <Icon name={icon} size={19} color={COLORS.iconColor} />
            <Typography
                sx={{
                    flex: 1,
                    fontFamily: FONTS.sans,
                    fontSize: 14,
                    fontWeight: 600,
                    color: COLORS.onSurface,
                }}
            >
                {label}
            </Typography>
            <Icon name="chevron_right" size={18} color={COLORS.textFaint} />
        </Box>
    );
}

function SettingsBody({ onBeforeLogout, initialView = 'main' }: SettingsBodyProps = {}) {
    // Which view is showing, and which side the incoming one slides from (null = no slide,
    // the first render).
    const [view, setView] = useState<SettingsView>(initialView);
    const [slideFrom, setSlideFrom] = useState<'left' | 'right' | null>(null);
    const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const showView = (next: SettingsView) => {
        // A drill-in arrives from the right; the list comes back from the left.
        setSlideFrom(next === 'main' ? 'left' : 'right');
        setView(next);
        scrollHostToTop(viewportRef.current);
    };
    const { user, updateDisplaySettings, logout } = useAuth();
    const { confirm } = useConfirmation();

    const handleLogout = async () => {
        // A guest has no way back in (docs/GUEST_MODE.md): logging out ends it for good, and the
        // server revokes its session so the hourly cleanup deletes it.
        const confirmed = await confirm(
            user?.isGuest
                ? "Log out of this guest account? It has no way to sign back in, so its cards and progress will be lost for good."
                : "Are you sure you want to log out?"
        );
        if (confirmed) {
            onBeforeLogout?.();
            logout();
        }
    };
    // The voice and the `autoSpeakSentence` the voice sample plays through — the automatic
    // path, so the sample obeys the narration mode the header chips set (silent in Mute).
    const { voice: narrationVoice, setVoice, autoSpeakSentence } = useTTS();
    // Tone coloring lives in the flp learn-settings blob (it is read by every surface
    // that renders a reading); this page is simply where it is now EDITED.
    const { settings: learnSettings, update: updateLearnSettings } = useFlashcardLearnSettings();

    // "Enable testing features" (docs/FEATURE_TESTING.md) — flipped from td's header
    // (TesterFeaturesToggle) since 2026-12-08; read here only to show the Soft
    // introductions card while testing features are live.
    const testingFeaturesOn = useTestingFeatures();
    // The soft-introduction override (docs/SOFT_INTRODUCTION.md § 5) — app-wide, device-local.
    const [softIntroOverride, setSoftIntroOverride] = useSoftIntroOverride();

    // Display preferences (docs/EXAMPLE_SENTENCES.md). Word spacing is account-level
    // (users."showSegmentSpaces", migration 129) rather than a device-local flp toggle,
    // so the eip and the cdp can never disagree. Chinese-only: Latin-script sentences
    // are always rendered spaced (SegmentedSentenceDisplay's isLatin branch), so the
    // switch would be a no-op for Spanish. selectedLanguage is nullable with a 'zh'
    // default in the DB, so treat "unset" as Chinese.
    const [displaySaving, setDisplaySaving] = useState(false);
    const weather = useWeatherEffectsSetting();
    const hintPawnEnabled = useHintPawnEnabled();
    const showDisplaySettings = (user?.selectedLanguage ?? 'zh') === 'zh';

    const handleToggleSegmentSpaces = async (next: boolean) => {
        setDisplaySaving(true);
        try {
            await updateDisplaySettings({ showSegmentSpaces: next });
        } catch {
            /* AuthContext surfaces the error; the switch reverts with the user state */
        } finally {
            setDisplaySaving(false);
        }
    };

    if (view !== 'main') {
        return (
            <Box ref={viewportRef} className="settings-page__view-viewport" sx={{ overflow: 'hidden' }}>
                <Box
                    key={view}
                    className={`settings-page__view settings-page__view--${view}`}
                    sx={slideFrom && !reduceMotion ? { animation: `${slideInFromRight} ${VIEW_SLIDE_MS}ms ${VIEW_SLIDE_EASING}` } : undefined}
                >
                    {/* Back to the settings list — a quiet text row, not a header: the
                        sheet's own header and tabs stay above it untouched. */}
                    <ButtonBase
                        className="settings-page__drill-in-back-row"
                        onClick={() => showView('main')}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            margin: '12px 14px 0',
                            padding: '6px 8px 6px 4px',
                            borderRadius: '10px',
                        }}
                    >
                        <Icon name="chevron_left" size={20} color={COLORS.iconColor} />
                        <Typography sx={{ fontFamily: FONTS.sans, fontSize: 13.5, fontWeight: 600, color: COLORS.onSurface }}>
                            Back
                        </Typography>
                    </ButtonBase>
                    {/* A guest's Create account navigates away, so the host sheet tears down first,
                        exactly as before a log out (the same "close at once" callback). */}
                    {view === 'account' ? <AccountSecurityBody onBeforeCreateAccount={onBeforeLogout} /> : <BlockedAccountsBody />}
                </Box>
            </Box>
        );
    }

    return (
        <Box ref={viewportRef} className="settings-page__view-viewport" sx={{ overflow: 'hidden' }}>
        <Box
            key="main"
            className="settings-page__view settings-page__view--main"
            sx={slideFrom && !reduceMotion ? { animation: `${slideInFromLeft} ${VIEW_SLIDE_MS}ms ${VIEW_SLIDE_EASING}` } : undefined}
        >
                {/* ── Soft introductions (testers, while testing features are on) ────
                    Its own card rather than a radio group inside Testing: the page's
                    one-control-per-card rule (see Voice below). Shown only while
                    testing features are on (td's header toggle), because `useSoftIntro` ignores the override
                    otherwise — a visible-but-inert control would mislead. Replaced the
                    tester-only header toggles on td and acp (2026-11-05). */}
                {testingFeaturesOn && (
                    <SettingsSection
                        className="settings-page__soft-intro-section"
                        icon="school"
                        title="Soft introductions"
                        description="Force every soft introduction into one style. Saved on this device only."
                    >
                        {SOFT_INTRO_OVERRIDE_OPTIONS.map((option) => (
                            <OptionRow
                                key={option.value}
                                className={`settings-page__soft-intro-option settings-page__soft-intro-option--${option.value}`}
                                name="soft-intro-override"
                                value={option.value}
                                checked={softIntroOverride === option.value}
                                onChange={(value) => setSoftIntroOverride(value as SoftIntroOverride)}
                                title={option.title}
                                subtitle={option.subtitle}
                            />
                        ))}
                    </SettingsSection>
                )}

                {/* ── About you — gender + date of birth (migration 164) ──────────
                    Asked at signup; editable here. Collected for Immersive World
                    (removed 2026-11-09); nothing reads it today. Its own component —
                    see AboutYouSections — to keep this page from growing further. */}
                <AboutYouSections />

                {/* ── Voice ───────────────────────────────────────────────────────
                    WHO reads to you. The other half of narration — WHETHER and WHERE
                    audio plays — is the narration mode, set by the AudioModeChip in each
                    audio-bearing header rather than here (the Narration section was
                    removed 2026-12-14). The voice has no other control in the app.

                    Tapping an option plays a sample, and plays it through
                    `autoSpeakSentence` — the AUTOMATIC path. So the sample obeys the
                    current mode: silent in Mute, and on whichever route is selected.
                    That keeps § 1's "changing a setting must not make a sound" rule intact
                    where it matters (a muted phone stays muted) while still letting the
                    choice be made by ear, which for a voice is the only way to make it. */}
                <SettingsSection
                    className="narration-voice-section"
                    icon="record_voice_over"
                    title="Voice"
                    description="Who reads to you."
                >
                    <OptionTileGrid className="narration-voice-tiles" ariaLabel="Voice" columns={2}>
                        {NARRATION_VOICE_OPTIONS.map((option) => (
                            <OptionTile
                                key={option.value}
                                className={`narration-voice-option narration-voice-option--${option.value}`}
                                name="narration-voice"
                                value={option.value}
                                checked={narrationVoice === option.value}
                                onChange={(value) => {
                                    const next = value as NarrationVoice;
                                    setVoice(next);
                                    // Pass `next` explicitly rather than relying on the store write
                                    // above: this callback closes over the PREVIOUS render's voice,
                                    // so the sample would otherwise demo the voice being replaced.
                                    const sample = VOICE_SAMPLE[user?.selectedLanguage ?? 'zh'];
                                    void autoSpeakSentence(sample.text, sample.pronunciation, next);
                                }}
                                title={option.title}
                            />
                        ))}
                    </OptionTileGrid>
                </SettingsSection>

                {/* ── Display ───────────────────────────────────────────────────────
                    The section shows for every language (weather is not a language
                    setting); its two reading rows are Chinese only (showDisplaySettings). */}
                <SettingsSection
                    className="settings-page__display-section"
                    icon="space_bar"
                    title="Display"
                >
                    {/* Weather on the Deck Tower's sky (docs/DECK_TOWER.md § "Weather").
                        Device-local like tone colouring; switching it on may ask for
                        location (useWeatherEffectsSetting). */}
                    <SwitchRow
                        className="settings-page__weather-row"
                        title="Weather effects"
                        subtitle={WEATHER_SUBTITLE[weather.error ?? 'none']}
                        control={
                            <Switch
                                checked={weather.enabled}
                                disabled={weather.busy}
                                onChange={(e) => { void weather.setEnabled(e.target.checked); }}
                                inputProps={{ 'aria-label': 'Weather effects' }}
                            />
                        }
                    />
                    {/* The flp's hint pawn (docs/HINT_PAWN.md § "The setting"). Device-local,
                        like the weather row above (useHintPawnSetting); default on. */}
                    <SwitchRow
                        className="settings-page__hint-pawn-row"
                        title="Study helper"
                        subtitle="A little pawn that gives hints while you study flashcards."
                        control={
                            <Switch
                                checked={hintPawnEnabled}
                                onChange={(e) => setHintPawnEnabled(e.target.checked)}
                                inputProps={{ 'aria-label': 'Study helper' }}
                            />
                        }
                    />
                {showDisplaySettings && (
                    <>
                        <SwitchRow
                            className="settings-page__segment-spaces-row"
                            title="Show spaces between words"
                            subtitle="Separates each word in example sentences, everywhere they appear."
                            control={
                                <Switch
                                    checked={user?.showSegmentSpaces === true}
                                    disabled={displaySaving}
                                    onChange={(e) => handleToggleSegmentSpaces(e.target.checked)}
                                    inputProps={{ 'aria-label': 'Show spaces between words' }}
                                />
                            }
                        />
                        {/* Tone coloring. Moved here from the flp settings sheet on
                            2026-08-28 (that sheet was then empty and was deleted): it is
                            a DISPLAY preference, applying to every reading the app
                            renders — flp, cdp, eip, the games, example sentences — not a
                            study control belonging to one page. Unlike the row above it
                            is still device-local (`flashcard.learn-settings`), not an
                            account column; it sits beside one because they answer the
                            same kind of question, not because they share a store. */}
                        <SwitchRow
                            className="settings-page__pinyin-color-row"
                            title="Color pinyin by tone"
                            subtitle="Tints each syllable by its tone, everywhere pinyin appears."
                            control={
                                <Switch
                                    checked={learnSettings.showPinyinColor}
                                    onChange={(e) => updateLearnSettings({ showPinyinColor: e.target.checked })}
                                    inputProps={{ 'aria-label': 'Color pinyin by tone' }}
                                />
                            }
                        />
                    </>
                )}
                </SettingsSection>

                {/* ── The drill-ins: Blocked accounts, then the write-heavy half ───
                    (artboard 11b). Each is a `.set` with no body: the artboard collapses
                    the section card into a single tappable row when all it does is open
                    another view. */}
                <SettingsDrillInRow
                    className="settings-page__blocked-accounts-row"
                    icon="block"
                    label="Blocked accounts"
                    onClick={() => showView('blocked')}
                />
                <SettingsDrillInRow
                    className="settings-page__account-security-row"
                    icon="lock"
                    label="Account & security"
                    onClick={() => showView('account')}
                />

                {/* ── Log Out — the `.btn3` outlined block, last on the page ─────────
                    Moved from the AccountSheet's General tab (2026-12-14). Same gutter as
                    the section cards (`.set`'s 18px side margin). */}
                <Box className="settings-page__logout" sx={{ margin: '14px 18px 0' }}>
                    <Button
                        className="settings-page__logout-button"
                        fullWidth
                        variant="outlined"
                        color="primary"
                        startIcon={<Icon name="logout" size={17} color="inherit" />}
                        onClick={() => { void handleLogout(); }}
                    >
                        Log Out
                    </Button>
                </Box>

        </Box>
        </Box>
    );
}

export default SettingsBody;
