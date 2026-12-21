-- archive/schema.sql — the Data Validation (Approve/Flag) system's schema, as it stood on
-- the DEV database (cow_db) on 2026-12-20, just before main removed the feature.
-- Schema only: by decision, no rows were kept (PPE's rows go to a one-off pg_dump taken
-- before migration 226 drops the table; see docs/DATA_VALIDATION_REMOVAL_DEPLOY_RUNBOOK.md
-- on main).
--
-- ⚠ DRIFT NOTE: this dev dump still carries "validations_validatorUserId_fkey" (FK to
-- users ON DELETE CASCADE), although migration 120 dropped that FK and is recorded in dev's
-- schema_migrations. The FK most likely came back with a /data-ppe-to-dev or init-schema
-- rebuild (database/init/01-init-schema.sql declared it). The intended schema per migration
-- 120 has NO FK on "validatorUserId". Drop that ALTER when reviving.
--
-- Part 1: users."isValidator" (migration 104). NOT dropped on main — it still gates
-- request-time lazy AI enrichment (LazyEnrichmentService.triggerForWord). Listed here for
-- completeness only; it already exists on a main database:
--   ALTER TABLE users ADD COLUMN IF NOT EXISTS "isValidator" BOOLEAN NOT NULL DEFAULT false;
--
-- Part 2: the validations table — pg_dump --schema-only --no-owner --no-privileges -t validations cow_db

--
-- PostgreSQL database dump
--

\restrict 3d6A3fLGl7EnKSz33CKOsoMN5eRgHPCjajUbcAOpenBblbvBRzga9pdQzH4lRcz

-- Dumped from database version 15.17
-- Dumped by pg_dump version 15.17

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: validations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.validations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    "entryId" integer NOT NULL,
    language character varying(10) NOT NULL,
    field character varying(50) NOT NULL,
    "validatorUserId" uuid NOT NULL,
    "validatorName" text NOT NULL,
    action character varying(20) NOT NULL,
    content text,
    "createdAt" timestamp without time zone DEFAULT now(),
    "senseLabel" text DEFAULT ''::text NOT NULL,
    CONSTRAINT validations_action_check CHECK (((action)::text = ANY ((ARRAY['approve'::character varying, 'flag'::character varying])::text[])))
);


--
-- Name: TABLE validations; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.validations IS 'Human validation records (approve/flag + reviewed content) per (entry, field, senseLabel). Kept off the det tables so prod data deploys (TRUNCATE+restore of dictionaryentries_*) never wipe them; backfills skip fields recorded here. senseLabel is '''' for entry-level fields and a definitionClusters[].sense label for per-sense fields. See docs/DATA_VALIDATION_SYSTEM.md.';


--
-- Name: COLUMN validations.content; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.validations.content IS 'Content copied verbatim from the validation doc on approve; NULL for flag (no suggested edit).';


--
-- Name: COLUMN validations."senseLabel"; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.validations."senseLabel" IS 'Which sense cluster this record reviews, addressed by the cluster''s `sense` label (definitionClusters[].sense — the same key vocabentries.selectedSense uses). Empty string = an ENTRY-LEVEL field (definitions / partsOfSpeech / difficulty / frequencyScore / exampleSentenceN), which has no sense. NOT NULL because it is part of validations_unique_per_user and Postgres treats NULLs as distinct there. See docs/DATA_VALIDATION_SYSTEM.md.';


--
-- Name: validations validations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.validations
    ADD CONSTRAINT validations_pkey PRIMARY KEY (id);


--
-- Name: validations validations_unique_per_user; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.validations
    ADD CONSTRAINT validations_unique_per_user UNIQUE ("entryId", language, field, "senseLabel", "validatorUserId");


--
-- Name: idx_validations_entry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_validations_entry ON public.validations USING btree ("entryId", language);


--
-- Name: idx_validations_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_validations_user ON public.validations USING btree ("validatorUserId");


--
-- Name: validations validations_validatorUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.validations
    ADD CONSTRAINT "validations_validatorUserId_fkey" FOREIGN KEY ("validatorUserId") REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 3d6A3fLGl7EnKSz33CKOsoMN5eRgHPCjajUbcAOpenBblbvBRzga9pdQzH4lRcz

