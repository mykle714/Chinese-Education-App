-- Migration 210: the per-account design library + a card's "use" link to a library design.
--
-- Replaces Community's copy-on-apply ("Add design to card" copied the author's iconLayout jsonb
-- onto the viewer's row) with a LIVE link (docs/COMMUNITY_PAGE.md § "Design library & use mode",
-- docs/CARD_ICON_LAYOUT.md § "Use mode").
--
--   design_library                — the designs a learner has saved from Community ("Add to
--                                   Designs"). A design is identified the same way votes identify
--                                   it: its OWNER's vet row, (ownerUserId, entryKey, language).
--                                   A row is a bookmark only; it holds no layout. UNIQUE so a
--                                   repeat "Add" is a no-op.
--
--   vocabentries_*."usingDesignOwnerId"
--                                 — when set, the card is in USE mode: it renders the design on
--                                   (usingDesignOwnerId, the SAME entryKey, the SAME language),
--                                   read live, so the author's later edits reach this card. The
--                                   card's own iconLayout/textLayout/textColors/cardColor are left
--                                   untouched underneath, so switching back to basic/adv restores
--                                   the learner's own work. NULL = basic/adv, inferred from
--                                   iconLayout geometry as before.
--
-- When the linked design stops existing (owner reset it to basic, deleted the card), reads fall
-- back silently to the card's own look and the link is left in place. ON DELETE SET NULL covers
-- the owner deleting their account.
--
-- Old copies made by the retired apply path are NOT migrated: they stay the copier's own
-- advanced design, credited to the original author through `author` (migration 119).
--
-- Additive: safe to auto-run by migrate.sh ahead of the new code (old code never reads these).
-- The es column is added for schema parity only (Spanish is paused; nothing es-specific uses it).

CREATE TABLE IF NOT EXISTS design_library (
    id             SERIAL PRIMARY KEY,
    "userId"       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- whose library
    "ownerUserId"  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- the design's vet-row owner
    "entryKey"     VARCHAR(64) NOT NULL,                                         -- the design's word
    language       VARCHAR(8)  NOT NULL,                                         -- 'zh' | 'es'
    "addedAt"      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_design_library_entry UNIQUE ("userId", "ownerUserId", "entryKey", language)
);

-- The use tray reads "my saved designs for this word": (userId, entryKey, language).
CREATE INDEX IF NOT EXISTS idx_design_library_user_entry
    ON design_library ("userId", "entryKey", language);

COMMENT ON TABLE design_library IS
    'Designs a learner saved from Community ("Add to Designs"). A design = its owner''s vet row '
    '(ownerUserId, entryKey, language); a row here is a bookmark, not a copy. A card links to one '
    'via vocabentries_*."usingDesignOwnerId". docs/COMMUNITY_PAGE.md.';

ALTER TABLE vocabentries_zh
    ADD COLUMN IF NOT EXISTS "usingDesignOwnerId" UUID REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE vocabentries_es
    ADD COLUMN IF NOT EXISTS "usingDesignOwnerId" UUID REFERENCES users(id) ON DELETE SET NULL;

COMMENT ON COLUMN vocabentries_zh."usingDesignOwnerId" IS
    'USE mode: render the design on (this user, same entryKey, same language) live instead of this '
    'row''s own look, which is kept underneath. NULL = basic/adv. docs/CARD_ICON_LAYOUT.md.';

COMMENT ON COLUMN vocabentries_es."usingDesignOwnerId" IS
    'USE mode: render the design on (this user, same entryKey, same language) live instead of this '
    'row''s own look, which is kept underneath. NULL = basic/adv. docs/CARD_ICON_LAYOUT.md.';
