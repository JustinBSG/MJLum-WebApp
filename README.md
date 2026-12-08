# MJLum — 麻雀諗

A scorekeeper for in-person Hong Kong Mahjong. Record winning hands, track player balances, and review settlement totals while everyone plays with physical tiles. The interface is Traditional Chinese (Hong Kong).

This tree is the Version 2 web client and server. Authenticated room screens load the cloud document before becoming usable; there is no editable in-memory fallback.

## Current release

**Version 2 · Release 1** application code is complete on `uat` and local UAT verification has passed. It is ready for hosted staging setup and real-device acceptance testing (`V01`–`V12`). The release is not accepted yet, so there is no release tag.

| Item | Value |
|---|---|
| Status | Code complete · Pending hosted setup & UAT acceptance |
| App version when accepted | `2.0.0` |
| Release | `1` |
| Git tag when accepted | `v2.0.0` |
| Platform | Web |

See the [release record](docs/releases/v2.0.0.md). A GM and a player both log in. A room may have more than one GM, and a GM writes the cloud room. A player joins by code or link and can only read.

## Features

- **Rules and score tables:** Hong Kong Mahjong presets, custom tables, configurable fan limits, payout settings, and a numeric keypad for amounts.
- **Player management:** seats, dealer selection, substitutions, seat swaps, and separate displays for seated and unseated players.
- **Hand scoring:** select winners, fan values, and self-draw or discard outcomes; preview balance changes before recording. Supported special cases include multiple winners, half-discard payments, false-win penalties, and liability payments.
- **Live scores and progress:** large balance displays, dealer indicators, prevailing-wind or hand-count views, and confirmation dialogs for draws and undo.
- **History and settlement:** the room's open game and past games, event and score tables, undo/redo, supported record edits, net balances, and unallocated Jackpot funds. Settlement does not generate transfer pairings.
- **Statistics and utilities:** player counts and rates, titles, radar charts, and animated rolls of one to nine dice with reduced-motion support.
- **Table-friendly interface:** large touch targets, clear selection states, a light theme, and an original Mahjong-tile mascot and loading screen.

Scoring follows the documented product rules. Unsupported combinations remain blocked rather than receiving an assumed formula. See the [scoring and session guide](docs/guide.md) for details.

## Quick start

The web client is in [`frontend/`](frontend/). The server is in [`backend/`](backend/).

You need Node.js **22.13+ within the 22.x series**, or **24.3+ within the 24.x series**, and npm.

From the repository root:

```powershell
cd frontend
npm ci
# Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.local
npm run web
```

Configure the public Supabase URL/key and deploy the backend schema/functions before using rooms. Refresh reloads the last accepted cloud document. Website deploy steps are in [frontend/DEPLOY.md](frontend/DEPLOY.md).

## Development

The web client uses **Expo SDK 58**, **React Native 0.88**, **React 19.3**, and **Expo Router**. Dependency versions are pinned in [`frontend/package-lock.json`](frontend/package-lock.json). The server is in [`backend/`](backend/). This tree has no phone project.

Run checks from the `frontend` directory:

```powershell
npm run lint
npm run typecheck
npm test
```

Checks for this branch are lint, TypeScript, and `npm test` in `frontend/` and `backend/`.

| Location | Purpose |
|---|---|
| [`frontend/src/app/`](frontend/src/app/) | Screens and navigation |
| [`frontend/src/components/`](frontend/src/components/) | Shared controls, tables, score displays, and animations |
| [`frontend/src/session/`](frontend/src/session/) | Session state, hand processing, history, and statistics |
| [`frontend/src/rules/`](frontend/src/rules/) | Presets and custom rule configuration |
| [`frontend/src/score/`](frontend/src/score/) | Exact-score arithmetic |
| [`frontend/`](frontend/) | Version 2 web client |
| [`backend/`](backend/) | Version 2 Supabase server |
| [`design-system/mjlum/`](design-system/mjlum/) | Visual guidelines and implementation notes |

In-memory repositories are test adapters only. Cloud saves use stable room IDs, authenticated membership and version preconditions.

## Documentation

| Document | Contents |
|---|---|
| [Documentation index](docs/README.md) | Product scope and document map |
| [Release record](docs/releases/v2.0.0.md) | Version 2 · Release 1: rooms, roles, and where the code lives |
| [Deployment tutorial](docs/deployment.md) | Step-by-step Supabase, Google OAuth/SMTP, Cron, and Cloudflare setup |
| [Website deploy](frontend/DEPLOY.md) | Cloudflare Workers static export |
| [Product and scoring guide](docs/guide.md) | Scoring rules, session behavior, and evidence behind decisions |
| [Feature guide](docs/features.md) | Implemented scorekeeper screens |
| [Web client](frontend/README.md) | Client, checks, and brand-asset generation |
| [Design system](design-system/mjlum/MASTER.md) | Colors, typography, accessibility, and interaction guidelines |

Version 2 · Release 1 is the web game room in [docs/releases/v2.0.0.md](docs/releases/v2.0.0.md). The client is in [frontend/](frontend/) and the server is in [backend/](backend/). All planned features and local UAT fixes are implemented on `uat`; only cloud provisioning (Supabase, Auth/SMTP, Cloudflare Workers), environment configuration, and hosted acceptance testing remain before cutting `v2.0.0`.

## UAT remediation

The [deployment and acceptance TODO](docs/TODO.md) tracks the completed UAT fixes, local verification, and the staging work needed before release acceptance.
