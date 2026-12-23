# Frontend Agent Guidelines

This document defines frontend-specific conventions for AI agents working in `/front/`. It takes precedence over the root `AGENTS.md` for decisions specific to the Next.js + Phaser frontend.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js (App Router) |
| UI Library | Material UI (MUI) v9 |
| Styling | Emotion (CSS-in-JS) |
| Game Engine | Phaser 3.90 |
| State | React hooks + Context |
| HTTP | Axios |
| Testing | Jest + React Testing Library + Happy DOM |

## Commands

| Task | Command |
|------|---------|
| Start dev server | `npm run dev` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Fix lint | `npx biome check --write` |
| Test | `npm test` |
| Browser smoke tests | `npm run test:e2e`, with the game up through `make up` |
| Typecheck | `npm run typecheck` |

## Directory Structure

```
front/src/
├── app/                    # Next.js App Router
│   ├── game/page.tsx       # Game page (renders PhaserGame)
│   ├── login/, register/   # Institution login and registration
│   ├── verify-email/                      # Institution e-mail confirmation, public
│   ├── forgot-password/, reset-password/  # Institution password reset, public
│   ├── institution/        # Institutional dashboard, gated by institutionGate.ts. `links/` holds the invite links
│   ├── termos/             # Public Terms of Use of DesconfIA and the dashboard. Fields in brackets wait for legal review
│   ├── privacidade/        # Public privacy notice and cookie policy, linked from the cookie banner
│   ├── api/institution/    # Server-side proxies to the back, with the institution token
│   ├── layout.tsx          # Root layout with providers
│   ├── page.tsx            # Redirects to /game
│   └── error.tsx           # Error boundaries
├── components/             # React components
│   ├── PhaserGame.tsx      # Phaser bootstrap component
│   ├── dashboard/          # Institutional dashboard cards, filters and states
│   └── ...
├── lib/                    # Utilities and business logic
│   ├── dashboard/          # Dashboard metrics types, BFF client, formatting and hooks
│   ├── persistence/        # Guest persistence in localStorage
│   ├── posthog/            # PostHog ready context, interview participant
│   ├── gameEventsApi.ts    # Game event queue sent to POST /api/v1/events
│   ├── gameSession.ts      # Game session id in sessionStorage
│   ├── badgeCatalog.ts     # Badge catalog, bundled with the front
│   ├── guestSession.ts     # Guest id stored in localStorage
│   ├── env.ts              # Zod-validated environment variables
│   ├── institution/        # Server-only calls to the back with the session's token
│   ├── inviteAttribution.ts  # Invite link first touch, claimed after the measurement consent
│   └── theme.ts            # MUI theme configuration
└── game/                   # Phaser 3 game domain (isolated from React)
    ├── scenes/             # Game scenes
    ├── objects/            # Game objects, UI panels, managers
    ├── mechanics/          # Game mechanic handlers
    ├── factories/          # Object factories
    ├── data/               # Level configs, mission registry
    └── constants/          # Game constants
```

## Safe Zones — Edit Autonomously

- `/front/src/components/` — React UI components
- `/front/src/lib/` — Utility functions, API clients, guest persistence
- `/front/src/game/` — Phaser game objects, scenes, mechanics, constants

### Ask-First Zones

- `/front/src/app/layout.tsx` — Root layout changes affect all pages
- `/front/src/app/game/page.tsx` — Main game page structure
- `/front/package.json` — Dependency changes
- `/front/next.config.ts` — Next.js configuration

## Conventions

### Next.js App Router

- Use **Server Components by default**. Only mark components `"use client"` when they need browser APIs, state, or effects.
- Phaser integration requires `"use client"`.
- Use `loading.tsx` for loading states where appropriate.

### Phaser Integration

- Phaser game logic lives **exclusively** in `/front/src/game/`. Never import Phaser into React components outside the `PhaserGame` bootstrap.
- The React shell (`PhaserGame.tsx`) waits for PostHog to start, then creates the Phaser instance with the guest id.
- Game-to-React communication uses **two parallel channels**: the shared `EventBus` (for event-driven consumers) and a direct Zustand store write via `useGameUIStore.getState().set*()` (for time-sensitive state that must survive React mount-timing races caused by Turbopack module isolation). Phaser scenes that expose UI state must write to **both**.
- Phaser scenes may read from the Zustand store via `useGameUIStore.getState()` at scene start to seed initial state (e.g., reading `progression.completedLevels` when re-entering the map after a completed level).
- Scene transitions, asset loading, and game state are managed inside Phaser scenes, not React.

### Styling (MUI + Emotion)

- Use MUI components (`Box`, `Stack`, `Typography`, `Button`, etc.) for all UI.
- Use the theme from `lib/theme.ts` for colors, spacing, and breakpoints.
- For custom styles, use Emotion's `sx` prop or `styled()` API.
- **Never** use Tailwind CSS, CSS Modules, or inline styles.
- Theme customization goes in `lib/theme.ts`.

### State Management

- React state: `useState`, `useReducer`, `useContext` for UI state.
- Player identity: the game has guest play only. The guest id comes from `getOrCreateGuestSessionId()` in `lib/guestSession.ts`.
- Institution identity: NextAuth v5 with the Credentials and Google providers, in `src/auth.ts` and the edge-safe `src/auth.config.ts`. The back's access token lives only in the encrypted session cookie. Server code reads it with `getBackendAccessToken()` from `lib/institution/backend.ts`. Never copy it into the session the browser sees, and never send an institution slug to the back.
- After a page changes the institution on the back, it calls `update({})` from `useSession`. The jwt callback ignores the payload and reads the slug, the name and the terms acceptance from the back's `GET /auth/institution/me`. Never copy those fields from the browser into the session.
- `src/institutionGate.ts` gates only `/institution`. `src/proxy.ts` calls it for those routes, so the game routes never need a session. Next 16 builds with only one `proxy.ts`, so do not add a `middleware.ts`.
- Invite attribution: `InviteAttribution` on `/game` keeps the `institution` and `group` of the link in `localStorage` and sends them to `POST /api/v1/invite-links/claim`. Only the back writes the signed `gp_invite` cookie, after the measurement consent. Never write that cookie from the front.
- Game state: Managed inside Phaser scenes via `scene.registry` and custom managers.
- **Never** add Zustand, Redux, or Jotai without human approval.

### Institutional Dashboard

- The summary at `/institution` reads only `GET /api/v1/dashboard/metrics` and `GET /api/v1/dashboard/benchmark`, through the BFF routes under `app/api/institution/dashboard`, which share `proxy.ts`. No card reads PostHog.
- The retry comparison, `components/dashboard/RetryComparison.tsx`, has its own request and states, so it never hides the indicators. Show each side with the number of people behind it, and never rank or color one side as better.
- The BFF forwards the session's token and the `from`, `to`, `group` and `phase` filters. It drops any other query key, so the browser never picks the institution.
- `lib/dashboard/types.ts` mirrors the back's response. Change it only together with the back's contract.
- When `sample.insufficient` is true, show "amostra insuficiente" instead of the numbers. Group options come from the response's `groups`.
- Each indicator carries one line explaining its calculation, from `INDICATOR_HELP` in `lib/dashboard/indicators.ts`.
- Tests and copy use corporate examples, such as teams and departments. "Turma" is "grupo" here.

### Analytics

- Send game events through `analytics` in `game/systems/AnalyticsSystem.ts`, the only place that sends them. The tracking plan is in `docs/produto/primeira-fase.md`, section Instrumentação.
- Each game event goes to the DesconfIA API at `POST /api/v1/events`, which feeds the institution dashboard, and to PostHog, which stays for technical diagnosis. nginx forwards `/api/v1/` to the back, so play through nginx, not on the Next port, to see events reach the API. The body follows the contract in that section: `eventId`, `sessionId`, `type`, `schemaVersion`, `contentVersion`, `timestamp` and `metadata`.
- `lib/gameEventsApi.ts` queues each event in localStorage before the first try. A retry sends the same `eventId`, and the back ignores one it already has. 4xx drops the event, except 429. 5xx, 429 and network errors retry with backoff. The queue flushes on load, on `online` and with `sendBeacon` on `pagehide`.
- `lib/gameSession.ts` keeps the `sessionId` in sessionStorage. The phase start and completion, `step: "level"`, go out once per session.
- The API takes `clue_id`, `decision`, `rating` and `laser_id` only as lowercase ASCII ids. `AnalyticsSystem` converts them before sending. `choice_ids` of a `progression_attempt` lists the picked options as such ids, or as `target:option`, and goes only to the API. Bump `CONTENT_VERSION` there when the phase content changes in a way the dashboard must tell apart.
- `src/proxy.ts`, the Next 16 name for middleware, sets the `gp_distinct_id` cookie, the anonymous player id the back stores with each event, only after the `measurement` consent. `POST /api/player` sets it right after the person accepts, and `DELETE /api/player` clears it.
- `components/ConsentBanner.tsx` runs `vanilla-cookieconsent`. `app/game/layout.tsx` and `app/privacidade/page.tsx` mount it, never the root layout, so `/institution`, `/login`, `/register` and the other institution pages do not show it. The invite link opens `/game`. Check `hasBrowserConsent()` from `lib/consent/categories.ts` before storing or sending anything that is not needed to play: `measurement` gates the API events, `analytics` gates PostHog.
- Progress goes out as three events: `progression_start`, `progression_attempt` and `progression_complete`. What varies (`level_id`, `step`, `floor`) is a property, never part of the event name.
- Leave to PostHog what it records on its own: sessions, page views, clicks on the React panels (`autocapture`), errors and web vitals.
- PostHog creates the guest's distinct id. On a first visit the guest id reuses it.
- Session replay records the game canvas at 15 fps. `preserveDrawingBuffer` in `game/main.ts` keeps the WebGL frame readable for it. Inputs stay masked.
- `capture_exceptions` sends uncaught errors to PostHog Error Tracking as `$exception`.
- `before_send` runs `stripUrlTokens` from `lib/posthog/stripUrlTokens.ts` on every event, replay included. It drops the `token` query parameter of the `/verify-email` and `/reset-password` links from every URL, so the single-use secret never reaches PostHog.
- `/game?participante=P03` identifies the PostHog person as `P03`, for interview sessions. See `lib/posthog/participant.ts`.
- `progression_complete` carries `duration_ms`. For a floor puzzle it counts from the first talk with Maria or the first try, and for a repair from the first time the terminal opens.

### Testing

- Co-locate tests with source: `Component.tsx` → `Component.test.tsx`.
- Use React Testing Library for component tests.
- Mock API calls with `jest.mock` or MSW.
- Happy DOM is the test environment.
- Browser smoke tests live in `front/e2e` and run with Playwright against the dev container. They run only locally, not in CI. The shared fixture in `e2e/fixtures.ts` fails a test on any uncaught error, console error or failed same-origin request.
- Browser tests reach a spot through `window.__desconfiaTest`, which the Game scene installs outside production. See `src/game/data/testApi.ts` and the helpers in `e2e/fixtures.ts`. Repair panels are played from their content files in `e2e/repairs.ts`.
- Never let Playwright start `next dev` on the host. The host and the dev container share `front/.next`, and a host dev server breaks the container's Turbopack cache.

## Patterns

### Adding a New Game Scene

1. Create `front/src/game/scenes/NewScene.ts`
2. Extend `Phaser.Scene` and implement `create()` and `update()`
3. Register the scene in `front/src/game/main.ts`
4. Add scene name to `front/src/game/constants/SceneNames.ts`

### Adding a New Game Event

1. Check first whether a progression event with a new `step` covers it
2. Add the event to `GameEventType` and its properties type to `front/src/game/types/AnalyticsTypes.ts`. Name it `object_action`, in snake_case with a present-tense verb
3. Add a function for it to `analytics` in `front/src/game/systems/AnalyticsSystem.ts`
4. Add it to the tracking plan in `docs/produto/primeira-fase.md`
5. The API refuses an unknown `type` or metadata key, so the back's event schema must take it before the front sends it

## Implementing from Figma (MCP)

When implementing a component from a Figma spec via the MCP server:

1. **Always fetch the node in isolation first.** Use `get_screenshot` with the component's own `nodeId` (not the full-screen frame). This gives the true bounding box and avoids coordinate offset errors from the parent frame.

2. **Figma coordinates are relative to the direct parent frame.** A child at `x=101, y=846` inside `text_box_fase` (which is at `x=33, y=784` inside the 1440px Home frame) does NOT mean 846px from the top of the screen. Always subtract the parent's origin when translating to CSS `top`/`left`.

3. **Convert absolute coordinates to MUI `sx` with ±2px tolerance.** After converting, compare a browser screenshot to the Figma screenshot. Font rendering (Inter, Jockey One loaded via Google Fonts) introduces 1–4px shift versus Figma's engine. Never assume pixel-perfect match without browser verification.

4. **The MCP reference code is Tailwind — convert to MUI `sx`.** The note in the response says "SUPER CRITICAL: convert to target stack." Do not copy Tailwind classes verbatim. Map `absolute top-10 left-12` → `sx={{ position: 'absolute', top: '40px', left: '45px' }}`.

5. **Fonts must be loaded before measuring.** If a font is not in the Next.js layout (via `next/font` or `<link>` in `_document`), the browser falls back to `sans-serif` and all spacing shifts. Verify font loading before closing a spacing investigation.

6. **For multi-state components, find ALL state frames before coding.** Ask the designer for the node IDs of each state (available, unavailable, completed, etc.) and fetch them separately. Do not infer state visuals from a single frame.

## Escalation

- **Adding player login or accounts** → Escalate to human (product decision). Institution login exists since #271
- **New dependencies** → Escalate to human
- **Phaser version upgrades** → Escalate to human
- **Next.js version upgrades** → Escalate to human
