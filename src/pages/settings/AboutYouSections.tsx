import { useState } from 'react';
import { Box, Button, IconButton, TextField, Typography } from '@mui/material';
import Icon from '../../components/Icon';
import { useAuth } from '../../AuthContext';
import { SettingsSection, OptionTileGrid, OptionTile } from '../../components/primitives';
import type { UserGender } from '../../types';
import {
    DEMOGRAPHICS_PURPOSE, EARLIEST_BIRTH_DATE, GENDER_CHOICES, PREFER_NOT_LABEL,
    birthDateProblem, formatBirthDate,
} from '../../utils/demographics';
import { COLORS } from '../../theme/colors';
import { FONTS } from '../../theme/fonts';

/**
 * The Settings half of the signup question "who are you?" — `users."gender"` and
 * `users."birthDate"` (migration 164). Two sections rather than one because the page's rule
 * is ONE control per card.
 *
 *   Gender         — a 2×2 `OptionTileGrid`: the three answers + "Prefer not to answer".
 *                    Saves on the tap, like every other picker on the page.
 *   Date of birth  — reads as text ("March 4, 1995" / "Not set") with a pencil (edit) button. Edit
 *                    opens three dropdowns (month · day · year) with Clear / Cancel / Confirm.
 *                    The ONE control in Settings with an explicit commit: a date is three
 *                    picks, and saving after each would write half-dates.
 *
 * `null` is a real answer ("Prefer not to answer" / a cleared date), not a missing one.
 * (No feature reads these today; Immersive World did — removed 2026-11-09, archived in
 * docs/ARCHIVED_FEATURES.md.)
 *
 * Layer: page-owned (only SettingsBody renders it), split out to keep SettingsBody short.
 * Depended on by: src/pages/settings/SettingsBody.tsx, docs/SHELF_REDESIGN.md entry 11.
 */

/** The four gender tiles, in signup's order: the three answers, then Prefer not. */
const GENDER_TILES: readonly { value: UserGender | 'prefer-not'; label: string }[] = [
    ...GENDER_CHOICES,
    { value: 'prefer-not', label: PREFER_NOT_LABEL },
];

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const EARLIEST_BIRTH_YEAR = Number(EARLIEST_BIRTH_DATE.slice(0, 4));

/**
 * Days in a month, for the Day dropdown. With no year picked yet a leap year (2000) is
 * assumed, so Feb 29 stays pickable until the year rules it out.
 */
function daysInMonth(month: number, year: number | null): number {
    return new Date(Date.UTC(year ?? 2000, month, 0)).getUTCDate();
}

/** The edit form's three picks, as the dropdowns hold them: '' = blank. */
interface DateDraft { month: string; day: string; year: string }

const BLANK_DRAFT: DateDraft = { month: '', day: '', year: '' };

function draftFromIso(iso: string | null): DateDraft {
    if (!iso) return BLANK_DRAFT;
    const [y, m, d] = iso.split('-');
    return { year: y, month: String(Number(m)), day: String(Number(d)) };
}

export function AboutYouSections() {
    const { user, updateDemographics } = useAuth();
    const gender = user?.gender ?? null;
    const savedBirthDate = user?.birthDate ?? null;

    /** A failed write, tagged with the section it belongs under. */
    const [saveError, setSaveError] = useState<{ section: 'gender' | 'birthDate'; message: string } | null>(null);

    // Date-of-birth edit mode. The draft is seeded from the stored date when Edit is tapped,
    // not kept in step with it afterwards — a save from another device mid-edit should not
    // overwrite picks the learner is making.
    const [editingDate, setEditingDate] = useState(false);
    const [draft, setDraft] = useState<DateDraft>(BLANK_DRAFT);
    const [dateError, setDateError] = useState<string | null>(null);
    const [savingDate, setSavingDate] = useState(false);

    /** Every write goes through here so a failure surfaces once, under its own section. Resolves true on success. */
    const save = async (patch: { gender?: UserGender | null; birthDate?: string | null }): Promise<boolean> => {
        const section = patch.gender !== undefined ? 'gender' : 'birthDate';
        setSaveError(null);
        try {
            await updateDemographics(patch);
            return true;
        } catch (error) {
            setSaveError({
                section,
                message: error instanceof Error ? error.message : 'Could not save your details',
            });
            return false;
        }
    };

    const errorLine = (section: 'gender' | 'birthDate') =>
        saveError?.section === section && (
            <Typography
                className="about-you-save-error"
                variant="caption"
                color="error"
                sx={{ display: 'block', pt: 1 }}
            >
                {saveError.message}
            </Typography>
        );

    const handleGender = (value: string) => {
        const next = value === 'prefer-not' ? null : (value as UserGender);
        if (next === gender) return; // no-op tap on the current answer
        void save({ gender: next });
    };

    // ── Date of birth ────────────────────────────────────────────────────────────

    const startEditingDate = () => {
        setDraft(draftFromIso(savedBirthDate));
        setDateError(null);
        setSaveError(null);
        setEditingDate(true);
    };

    const cancelEditingDate = () => {
        setEditingDate(false);
        setDateError(null);
    };

    /**
     * One pick changed. A month or year change can leave the day past the month's end
     * (Mar 31 → Feb), so the day is blanked rather than silently rolled into the next month.
     */
    const updateDraft = (field: keyof DateDraft, value: string) => {
        setDateError(null);
        setDraft((prev) => {
            const next = { ...prev, [field]: value };
            if (next.day && next.month) {
                const max = daysInMonth(Number(next.month), next.year ? Number(next.year) : null);
                if (Number(next.day) > max) next.day = '';
            }
            return next;
        });
    };

    /**
     * Confirm. All three blank = clear the date (saved as null); all three picked = a date,
     * checked by the shared `birthDateProblem` (the server's rule); anything in between is
     * refused with a message and nothing is sent.
     */
    const confirmDate = async () => {
        const filled = [draft.month, draft.day, draft.year].filter(Boolean).length;
        let next: string | null;
        if (filled === 0) {
            next = null;
        } else if (filled < 3) {
            setDateError('Pick a month, day and year, or clear all three.');
            return;
        } else {
            next = `${draft.year}-${draft.month.padStart(2, '0')}-${draft.day.padStart(2, '0')}`;
            const problem = birthDateProblem(next);
            if (problem) {
                setDateError(problem);
                return;
            }
        }
        if (next === savedBirthDate) {
            setEditingDate(false); // nothing changed — no write
            return;
        }
        setSavingDate(true);
        const ok = await save({ birthDate: next });
        setSavingDate(false);
        if (ok) setEditingDate(false); // on failure, stay open with the picks intact
    };

    const currentYear = new Date().getFullYear();
    const years: number[] = [];
    for (let y = currentYear; y >= EARLIEST_BIRTH_YEAR; y--) years.push(y);
    const dayCount = draft.month ? daysInMonth(Number(draft.month), draft.year ? Number(draft.year) : null) : 31;

    /** One of the three dropdowns. Native `<select>` so a phone shows its own picker wheel. */
    const dateSelect = (field: keyof DateDraft, label: string, options: { value: string; label: string }[], flex: number) => (
        <TextField
            className={`about-you-birth-date-select about-you-birth-date-select--${field}`}
            select
            size="small"
            label={label}
            value={draft[field]}
            onChange={(e) => updateDraft(field, e.target.value)}
            disabled={savingDate}
            SelectProps={{ native: true }}
            InputLabelProps={{ shrink: true }}
            sx={{ flex, minWidth: 0 }}
        >
            <option value="">—</option>
            {options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
            ))}
        </TextField>
    );

    return (
        <>
            <SettingsSection
                className="about-you-gender-section"
                icon="person"
                title="Gender"
                description={DEMOGRAPHICS_PURPOSE}
            >
                <OptionTileGrid className="about-you-gender-tiles" ariaLabel="Gender" columns={2}>
                    {GENDER_TILES.map((choice) => (
                        <OptionTile
                            key={choice.value}
                            className={`about-you-gender-option about-you-gender-option--${choice.value}`}
                            name="about-you-gender"
                            value={choice.value}
                            checked={choice.value === 'prefer-not' ? gender === null : gender === choice.value}
                            onChange={handleGender}
                            title={choice.label}
                        />
                    ))}
                </OptionTileGrid>
                {errorLine('gender')}
            </SettingsSection>

            <SettingsSection
                className="about-you-birth-date-section"
                icon="cake"
                title="Date of birth"
                description="Private. Characters only get a rough idea of your age, never the date."
            >
                {!editingDate ? (
                    // Read mode: the date as text, the pencil (edit) button on the right.
                    <Box
                        className="about-you-birth-date-display"
                        sx={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '11px' }}
                    >
                        <Typography
                            className="about-you-birth-date-value"
                            sx={{
                                flex: 1,
                                fontFamily: FONTS.sans,
                                fontSize: 14,
                                fontWeight: savedBirthDate ? 600 : 400,
                                color: savedBirthDate ? COLORS.onSurface : COLORS.textSecondary,
                            }}
                        >
                            {savedBirthDate ? formatBirthDate(savedBirthDate) : 'Not set'}
                        </Typography>
                        {/* Pencil, not a word: it reads as "edit" at a glance and keeps the
                            row quiet. Carries the app's button outline (CLAUDE.md § Buttons). */}
                        <IconButton
                            className="about-you-birth-date-edit-button"
                            aria-label="Edit date of birth"
                            size="small"
                            onClick={startEditingDate}
                            sx={{ border: `1px solid ${COLORS.border}`, borderRadius: '10px', padding: '6px' }}
                        >
                            <Icon name="edit" size={18} color={COLORS.iconColor} />
                        </IconButton>
                    </Box>
                ) : (
                    // Edit mode: month · day · year, then Clear | Cancel · Confirm.
                    <Box className="about-you-birth-date-editor" sx={{ marginTop: '13px' }}>
                        <Box className="about-you-birth-date-selects" sx={{ display: 'flex', gap: '8px' }}>
                            {dateSelect('month', 'Month', MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name })), 1.5)}
                            {dateSelect('day', 'Day', Array.from({ length: dayCount }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })), 0.9)}
                            {dateSelect('year', 'Year', years.map((y) => ({ value: String(y), label: String(y) })), 1.1)}
                        </Box>
                        {dateError && (
                            <Typography
                                className="about-you-birth-date-error"
                                variant="caption"
                                color="error"
                                sx={{ display: 'block', pt: 1 }}
                            >
                                {dateError}
                            </Typography>
                        )}
                        <Box
                            className="about-you-birth-date-actions"
                            sx={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}
                        >
                            {/* Clear blanks all three picks; Confirm then saves "no date". */}
                            <Button
                                className="about-you-birth-date-clear-button"
                                variant="text"
                                size="small"
                                onClick={() => { setDraft(BLANK_DRAFT); setDateError(null); }}
                                disabled={savingDate}
                                sx={{ marginRight: 'auto' }}
                            >
                                Clear
                            </Button>
                            <Button
                                className="about-you-birth-date-cancel-button"
                                variant="outlined"
                                size="small"
                                onClick={cancelEditingDate}
                                disabled={savingDate}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="about-you-birth-date-confirm-button"
                                variant="contained"
                                size="small"
                                onClick={() => { void confirmDate(); }}
                                disabled={savingDate}
                            >
                                {savingDate ? 'Saving…' : 'Confirm'}
                            </Button>
                        </Box>
                    </Box>
                )}
                {errorLine('birthDate')}
            </SettingsSection>
        </>
    );
}
