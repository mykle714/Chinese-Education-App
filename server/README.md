# Vocabulary API Server

This is the backend API server for the vocabulary application, providing endpoints for managing vocabulary entries and users.

## Features

- RESTful API endpoints for vocabulary entries and users
- TypeScript for strong typing and better code quality
- Express.js for handling HTTP requests
- PostgreSQL database integration with DAL architecture
- JWT authentication with bcrypt password hashing
- Error handling with custom error types
- Docker containerization for consistent deployment

## API Endpoints

### Authentication
- `POST /api/auth/login` - Sign in with email + password
- `POST /api/auth/email/sendCode`, `/email/verifyCode`, `/password/reset`, `/phone/verify`,
  `/signUp`, `GET /api/auth/usernameAvailable`, `GET /api/auth/methods` - identifier-first
  sign-in and verify-first sign-up (docs/LOGIN_REWORK.md § 4; `SignInController`)
- `POST /api/auth/stepUp/*`, `/email/startChange`, `/email/confirmChange`, `/phone/change`,
  `PUT /api/users/username`, `PUT /api/users/name`, `DELETE /api/auth/deleteAccount` -
  account channels and step-up re-auth
- `POST /api/auth/logout` - Logout a user
- `GET /api/auth/me` - Get current authenticated user
- `POST /api/auth/changePassword` - Change user password

### Vocabulary Entries
All protected; registered in `server/routes/vocabEntryRoutes.ts`. Cards enter the library
through `addToLibrary` (or acp's sort), not a generic create endpoint.
- `POST /api/vocabEntries/addToLibrary` - Add a card to the library
- `GET /api/vocabEntries/libraryStatus?entryKey=&language=` - Whether one word is in the library
- `POST /api/vocabEntries/removeFromLibrary` - Remove a card from the library
- `POST /api/vocabEntries/byTokens` - Get vocabulary entries by tokens
- `GET /api/vocabEntries/:id` - Get a specific vocabulary entry by ID
- `PUT /api/vocabEntries/:id` - Update a vocabulary entry
- `PATCH /api/vocabEntries/:id/iconLayout` - Save a card's custom icon layout
- `PATCH /api/vocabEntries/:id/selectedSense` - Save the learner's chosen sense

### Users
- `GET /api/users/:id` - Get your OWN user row (protected, self-only — another id is a 403)
- `POST /api/users` - Create a new user (protected, admin only)

### Reading Materials
- `GET /api/texts` - Get all reading texts (protected)

### OnDeck Vocabulary
- `GET /api/onDeck/libraryCards` - Get all library cards (protected)
- `GET /api/onDeck/masteredLibraryCards` - Get mastered library cards (protected)
- `GET /api/onDeck/nonMasteredLibraryCards` - Get non-mastered library cards (protected)
- `GET /api/onDeck/distributedWorkingLoop` - Get distributed working loop cards (protected)

## Project Structure

```
server/
├── controllers/           # Request handlers
│   ├── UserController.ts
│   ├── VocabEntryController.ts
│   └── OnDeckVocabController.ts
├── dal/                   # Data Access Layer
│   ├── base/             # Base DAL classes
│   ├── implementations/  # Concrete DAL implementations
│   ├── interfaces/       # DAL interfaces
│   └── setup.ts          # DAL configuration
├── services/             # Business logic layer
│   ├── UserService.ts
│   ├── VocabEntryService.ts
│   └── OnDeckVocabService.ts
├── routes/               # HTTP route layer — one router per feature area
│   ├── authRoutes.ts     # /api/auth/* (login/register behind authLimiter)
│   ├── userRoutes.ts     # /api/users/* incl. minute-points + wins
│   ├── vocabEntryRoutes.ts
│   ├── flashcardRoutes.ts # mark/undo (inline logic — candidate for service extraction)
│   ├── textRoutes.ts
│   ├── onDeckRoutes.ts
│   ├── starterPacksRoutes.ts
│   ├── dictionaryRoutes.ts
│   ├── speedReadingRoutes.ts # /api/games/speedReading/* (Speed Reading's distractors)
│   ├── mediaRoutes.ts    # TTS + icons8 (behind proxyLimiter)
│   ├── handwritingRoutes.ts
│   ├── diagnosticsRoutes.ts # unauthenticated sinks (behind diagnosticsLimiter)
│   └── metaRoutes.ts     # changelog + health
├── middleware/
│   └── rateLimits.ts     # per-route-group express-rate-limit configs
├── types/                # TypeScript type definitions
│   ├── index.ts          # Shared type definitions
│   └── dal.ts            # DAL-specific types
├── tests/                # Test scripts and SQL queries
├── authMiddleware.ts     # JWT authentication middleware
├── db.ts                 # Database connection setup
├── db-config.ts          # Database configuration
├── server.ts             # App bootstrap only: env, helmet/CORS/parsers, router mounts, listen
├── Dockerfile            # Docker container configuration
├── .dockerignore         # keeps secrets/logs/node_modules out of image layers
├── tsconfig.json         # TypeScript configuration
└── package.json          # Project dependencies and scripts
```

## Getting Started (Docker - Recommended)

### Prerequisites
- Docker Engine 20.10+
- Docker Compose 2.0+

### Quick Start
From the project root directory:

```bash
# Start all services (frontend, backend, database)
docker-compose up --build

# The backend will be available at http://localhost:5000
# Database will be automatically set up with test data
```

### Development with Docker
```bash
# Start in development mode with hot reload
docker-compose up --build

# View backend logs
docker-compose logs -f backend

# Execute commands in backend container
docker-compose exec backend sh

# Access database
docker-compose exec postgres psql -U cow_user -d cow_db
```

## Alternative: Manual Setup (Not Recommended)

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL database

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the server directory:
   ```bash
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=cow_db
   DB_USER=cow_user
   DB_PASSWORD=your-password
   JWT_SECRET=your-jwt-secret
   PORT=5000
   NODE_ENV=development
   ```

3. Set up PostgreSQL database and run initialization scripts

4. Build the TypeScript code:
   ```bash
   npm run build
   ```

5. Start the server:
   ```bash
   npm start
   ```

### Development (Manual)
For development with automatic reloading:
```bash
npm run dev
```

## Architecture

### DAL (Data Access Layer) Pattern
The server uses a clean architecture with:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic
- **DAL**: Abstract database operations
- **Models**: Define data structures

### Database
- **PostgreSQL**: Primary database with UTF-8 support for Chinese characters
- **Automatic Setup**: Docker containers include database initialization
- **Test Data**: Automatically creates test users and sample data

### Tests
- **`npm test`** — the pure suite (`vitest.config.ts`, `__tests__/**/*.test.ts`). No database, no network; safe as a commit gate.
- **`npm run test:integration`** — real SQL against a throwaway `cow_test` database inside the dev `cow-postgres` container, built fresh each run (dev schema + every not-yet-applied migration via `database/deploy/migrate.sh`). Skips cleanly when the container is down. → [docs/INTEGRATION_TESTS.md](../docs/INTEGRATION_TESTS.md)

### Authentication
- **JWT Tokens**: Secure authentication with configurable expiration
- **bcrypt**: Password hashing for security
- **Middleware**: Protected routes require valid JWT tokens

## TypeScript Benefits

This project uses TypeScript to provide:

1. **Strong typing** for better code quality and fewer runtime errors
2. **Better IDE support** with autocompletion and type checking
3. **Self-documenting code** with explicit type definitions
4. **Improved maintainability** and scalability
5. **Compile-time error detection** before deployment

## Docker Benefits

Docker containerization provides:

1. **Consistent environment** across development and production
2. **Easy setup** with single command deployment
3. **Isolated dependencies** preventing conflicts
4. **Scalable architecture** ready for PPE deployment
5. **Automatic database setup** with test data
