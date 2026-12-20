import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

// Feature routers — every route registration lives in server/routes/*, one file
// per feature area. This file is only the app bootstrap: env, security
// middleware, CORS, parsers, router mounts, listen.
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import stickerRoutes from './routes/stickerRoutes.js';
import vocabEntryRoutes from './routes/vocabEntryRoutes.js';
import flashcardRoutes from './routes/flashcardRoutes.js';
import textRoutes from './routes/textRoutes.js';
import validationRoutes from './routes/validationRoutes.js';
import onDeckRoutes from './routes/onDeckRoutes.js';
import writingGridRoutes from './routes/writingGridRoutes.js';
import superpositionRoutes from './routes/superpositionRoutes.js';
import writingNotebookRoutes from './routes/writingNotebookRoutes.js';
import starterPacksRoutes from './routes/starterPacksRoutes.js';
import dictionaryRoutes from './routes/dictionaryRoutes.js';
import speedReadingRoutes from './routes/speedReadingRoutes.js';
import memoryMapRoutes from './routes/memoryMapRoutes.js';
import focusModeRoutes from './routes/focusModeRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import followRoutes from './routes/followRoutes.js';
import arenaRoutes from './routes/arenaRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import studyChallengeRoutes from './routes/studyChallengeRoutes.js';
import sentenceTilesRoutes from './routes/sentenceTilesRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import handwritingRoutes from './routes/handwritingRoutes.js';
import diagnosticsRoutes from './routes/diagnosticsRoutes.js';
import metaRoutes from './routes/metaRoutes.js';
import storyRoutes from './routes/storyRoutes.js';
import voiceRoutes, { attachVoiceSocket } from './routes/voiceRoutes.js';
import { attachImposterSocket } from './routes/imposterRoutes.js';
import { attachLaunchDuelSocket } from './routes/launchDuelRoutes.js';
import { isFeatureEnabled, isGameEnabled } from './contracts/featureFlags.js';
import { writeLimiter } from './middleware/rateLimits.js';
import { isAllowedOrigin } from './middleware/allowedOrigins.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '5000');

// Exactly one trusted proxy hop: in PPE the backend is only reachable through
// the TLS-terminating nginx frontend container (host binding is 127.0.0.1:5002),
// so req.ip resolves to the real client for rate limiting. Dev connections are
// direct and unaffected.
app.set('trust proxy', 1);

// Baseline security headers (X-Content-Type-Options, frame protections, etc.).
// This server only returns JSON/audio/image bytes — helmet defaults are safe
// because the SPA is served by the separate frontend container.
app.use(helmet());

// Enable CORS for all routes with credentials
app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if(!origin) return callback(null, true);

    // One list shared with the voice WebSocket's Origin check (middleware/allowedOrigins.ts).
    if(isAllowedOrigin(origin)) {
      callback(null, true);
    } else {
      console.warn(`Origin ${origin} not allowed by CORS`);
      callback(null, false);
    }
  },
  credentials: true,
  // A cross-origin client (the Capacitor app) can only read a response header the
  // server exposes. X-Focus-Ended signals that a request switched focus mode off
  // (docs/FOCUS_MODE.md § 4) — must match FOCUS_ENDED_HEADER in contracts/focusMode.ts.
  exposedHeaders: ['X-Focus-Ended'],
}));

// Middleware to parse JSON bodies and cookies
app.use(express.json());
app.use(cookieParser());

// Fail fast if the JWT secret is missing. Without this check the app boots fine
// and every login/refresh 500s deep inside jwt.sign, which is much harder to
// diagnose than an immediate startup crash.
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required — refusing to start without it');
}

// Per-user cap on write traffic, ahead of every router. Mounted here rather than
// per-route so a new endpoint is covered the day it is added instead of the day
// someone remembers to add a limiter to it. Reads are skipped inside the limiter.
// Must sit AFTER cookieParser (it reads the auth cookie as a fallback key) and
// after the JWT_SECRET guard above (it verifies tokens to key on userId).
app.use(writeLimiter);

// Mount feature routers. Each router registers its full /api/... paths, so
// mount order only matters where paths could overlap (they don't across files).
app.use(authRoutes);
app.use(userRoutes);
app.use(stickerRoutes);
app.use(vocabEntryRoutes);
app.use(flashcardRoutes);
app.use(textRoutes);
app.use(validationRoutes);
app.use(onDeckRoutes);
// Focus mode (docs/FOCUS_MODE.md) — /api/focus/*.
app.use(focusModeRoutes);
app.use(starterPacksRoutes);
app.use(dictionaryRoutes);
// Speed Reading owns the /api/games/speedReading/* namespace.
app.use(speedReadingRoutes);
app.use(memoryMapRoutes);
// Writing Grid (docs/WRITING_PRACTICE_REWORK.md § 2) — gated by its game flag.
if (isGameEnabled('writing-grid')) app.use(writingGridRoutes);
if (isGameEnabled('superposition')) app.use(superpositionRoutes);
// Writing Notebook (docs/WRITING_NOTEBOOK.md) — a page, not a game, so a FEATURE flag.
if (isFeatureEnabled('writingNotebook')) app.use(writingNotebookRoutes);
// Community is flagged (server/contracts/featureFlags.ts). Not mounting the router IS
// the gate: every /api/community/* path then 404s like any unknown route. The second
// half of the gate is GET /api/users/:userId/designs, which serves the same designs
// from userRoutes.ts and so cannot be covered from here.
if (isFeatureEnabled('community')) app.use(communityRoutes);
app.use(leaderboardRoutes);
app.use(adminRoutes);
app.use(followRoutes);
// Arena is flagged (server/contracts/featureFlags.ts). Unlike community and Study
// Challenge, arena has NO endpoint outside this router — all six live in
// arenaRoutes.ts — so this single mount is the whole server gate. See the note in
// featureFlags.ts about the one arena field that still rides GET /api/users/:id.
if (isFeatureEnabled('arena')) app.use(arenaRoutes);
// The Deck Tower's weather (docs/DECK_TOWER.md § "Weather"). Unflagged: it only READS the
// geoCell the arena's location opt-in writes — see the note in weatherRoutes.ts.
app.use(weatherRoutes);
// Study Challenge is flagged (server/contracts/featureFlags.ts). As with community, the
// router covers /api/studyChallenges/* only — the challenge BOARD is served by
// ?challengeId= on /api/onDeck/*, gated inside OnDeckVocabController instead.
if (isFeatureEnabled('studyChallenge')) app.use(studyChallengeRoutes);
// Adventures (cyoa, docs/CYOA_FEATURE.md) — every story endpoint lives in this one router.
if (isFeatureEnabled('cyoa')) app.use(storyRoutes);
// Sentence Tiles (docs/SENTENCE_TILES_GAME.md) — every endpoint lives in this one router.
if (isFeatureEnabled('sentenceTiles')) app.use(sentenceTilesRoutes);
// Voice Assistant (docs/VOICE_ASSISTANT.md): REST here, the WebSocket attached after listen.
if (isFeatureEnabled('voiceAssistant')) app.use(voiceRoutes);
app.use(mediaRoutes);
app.use(handwritingRoutes);
app.use(diagnosticsRoutes);
app.use(metaRoutes);
// Start the server - bind to 0.0.0.0 to accept connections from all interfaces (required for Docker networking)
const httpServer = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT} on all interfaces (0.0.0.0)`);
});
// WebSockets, each behind its feature flag, all dispatched by one upgrade listener
// (routes/socketUpgrade.ts): the voice tutor's session (/api/voice/session, same flag as its
// router) and the Imposter game (/api/imposter/socket — its only server chokepoint, no REST)
// and the Launch duel (/api/launchDuel/socket — likewise).
if (isFeatureEnabled('voiceAssistant')) attachVoiceSocket(httpServer);
if (isFeatureEnabled('imposter')) attachImposterSocket(httpServer);
if (isFeatureEnabled('launchDuel')) attachLaunchDuelSocket(httpServer);
