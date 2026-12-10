import { useEffect, type RefObject } from "react";

/**
 * Enter presses Continue, on every login window (owner, 2026-12-10).
 *
 * Every login step is a <form> whose gold (primary) plate is its submit button, so Enter already
 * submits while a text field has focus (the browser's implicit submission). This hook covers the
 * moments when NO field has focus and Enter would otherwise do nothing:
 *   - the phone number was just completed (PhoneDigitsField lets go of the field on the last digit);
 *   - a window whose only action is a button ("Text me a code" / "Send code" before a code exists);
 *   - after a tap on a header, link or chip (an accordion header, a gender chip), which leaves
 *     focus on that button: Enter there would re-press the button instead of continuing.
 *
 * Rules:
 *   - a focused text field: left to the browser (its own form's implicit submission), so a submit
 *     is never doubled;
 *   - a button focused BY KEYBOARD (`:focus-visible`): left to the browser, so Tab-then-Enter still
 *     presses the button the learner tabbed to;
 *   - otherwise: click the live window's continue button. That is a primary plate of type submit
 *     (`.login-plate-button--primary[type="submit"]`, loginUi.tsx → PlateButton) inside the live
 *     card (not WindowSlide's inert outgoing clone) and not inside a folded accordion section.
 *     A disabled or busy button ignores the click, exactly as a tap would.
 *
 * Layer: page hook (src/pages/login/). Used by src/pages/LoginPage.tsx.
 * Docs: docs/LOGIN_REWORK.md.
 */
const CONTINUE_SELECTOR = '.login-window-slide:not([inert]) .login-plate-button--primary[type="submit"]';

/** Inputs whose Enter the browser turns into a form submit (or that type a newline). */
function isTextEntry(el: Element | null): boolean {
    if (!el) return false;
    if (el instanceof HTMLTextAreaElement) return true;
    if (el instanceof HTMLInputElement) return !["button", "submit", "reset", "checkbox", "radio"].includes(el.type);
    return el instanceof HTMLElement && el.isContentEditable;
}

function isKeyboardFocused(el: Element | null): boolean {
    if (!el || el === document.body) return false;
    try {
        return el.matches(":focus-visible");
    } catch {
        return false; // an engine without :focus-visible: treat as tapped
    }
}

export function useEnterToContinue(rootRef: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Enter" || e.repeat || e.isComposing || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
            const root = rootRef.current;
            if (!root) return;
            const active = document.activeElement;
            // Only for the login page itself (nothing focused, or something on the page).
            if (active && active !== document.body && !root.contains(active)) return;
            if (isTextEntry(active) || isKeyboardFocused(active)) return;
            const button = Array.from(root.querySelectorAll<HTMLButtonElement>(CONTINUE_SELECTOR)).find((b) => {
                const section = b.closest(".login-accordion__item");
                return !section || section.classList.contains("login-accordion__item--open");
            });
            if (!button) return;
            e.preventDefault(); // stops a tapped header / chip from being re-pressed
            button.click();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [rootRef]);
}
