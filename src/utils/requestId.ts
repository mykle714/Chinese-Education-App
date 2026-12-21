/**
 * A fresh v4 UUID naming one client request, for server endpoints that dedupe a
 * retry by id (today: `POST /api/flashcards/mark`'s `requestId`, migration 224 —
 * docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Retried marks are idempotent").
 *
 * Mint it ONCE per logical action and reuse it on every retry of that action; a new
 * id per attempt defeats the dedupe.
 *
 * `crypto.randomUUID` exists only in a secure context (https, localhost, the
 * Capacitor scheme) and from iOS 15.4 / Safari 15.4. The `getRandomValues` fallback
 * covers a dev box reached over a LAN IP on plain http, and older WebKit.
 *
 * Consumer: src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts → handleCardDismiss.
 */
export function newRequestId(): string {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
