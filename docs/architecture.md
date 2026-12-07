# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Use React route components with `src/api/client.ts` for relative `/api` requests, Bootstrap cards, and accessible loading, empty, success, and error states.
- Logic tier decision: Keep Express routes thin and place validation and API behavior in explicit service functions in `src/services/octofitService.ts`.
- Data tier decision: Enforce required fields and references in Mongoose schemas, with stable upsert-based seed records and no collection clearing.
- Activity tracking approach: Validate object IDs and positive minutes, verify that the user and team exist, calculate points from submitted minutes, and record the creation date.
- Team management approach: Require a name and mascot, default members to an empty array, validate member IDs and existing users, and keep team membership in sync for created teams.
- Leaderboard approach: Aggregate activity points by team, sort totals highest first, break ties by team name, and assign one-based ranks.
- Workout suggestions approach: Resolve the user by email, inspect recent activity patterns, prefer workouts matching the pattern or fitness goal, and explain the match in a reason; unknown users return `404`.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Initial failure: 4 of 5 tests failed because Mongoose fields and seed relationships were incomplete.
  - Final result: 5 of 5 tests pass.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Initial failure: all 4 tests failed because API services were placeholders or returned incomplete leaderboard/suggestion data.
  - Final result: 4 of 4 tests pass.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Initial failure: all 15 tests failed because route components were placeholders.
  - Final result: 15 of 15 tests pass.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Final result: TypeScript build passes.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Final result: TypeScript and Vite production build pass.
