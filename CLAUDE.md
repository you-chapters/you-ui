# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

No obvious comments in code - only comment complex/non-obvious logic.

## Environment

Copy `ui/.env.example` to `ui/.env.local` and fill in the Cognito values before running locally:
```
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_USER_POOL_CLIENT_ID=
```

## Architecture

**Data flow**: Pages call `src/api/` modules → fetch against a backend at relative `BASE_URL` (`''`) → typed via `src/types/`.

**Auth** (`src/lib/amplify.ts`, `src/context/AuthContext.tsx`): Amplify configured once at startup. `AuthProvider` exposes `useAuth()` — `{ user, loading, signOut, refresh }`. `user.displayName` is `preferred_username` with email/sub as fallbacks. `ProtectedRoute` redirects unauthenticated users to `/login`.

**API layer**:
- `src/api/client.ts` — `apiFetch<T>` attaches `Authorization: Bearer <idToken>` via Amplify's `fetchAuthSession`.
- `src/api/entries.ts` — `createEntry`, `getEntry`, `listEntries`, `searchEntries` (`POST /entries/search`).
- `src/api/summary.ts` — `getSummary(period: 7 | 30)` → `GET /entries/summary?period=N`.

## Deployment

Deploys happen automatically via CI/CD on push to `main` (`.github/workflows/ci.yml`). Before answering any question about deploying a change to AWS, read that workflow file first — do not recommend running commands locally unless CI/CD is ruled out.