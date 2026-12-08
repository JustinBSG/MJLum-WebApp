# MJLum documentation

This tree is **Version 2 · Release 1**, a web scorekeeper. All planned application code and local UAT fixes are complete on `uat`, and the project is ready for hosted staging setup and real-device acceptance testing. The release is not yet accepted, so there is no release commit and no `v2.0.0` tag. The web client is in [frontend/](../frontend/). The server is in [backend/](../backend/).

MJLum (麻雀諗) records an in-person Hong Kong Mahjong game. The third character of its Chinese name is 諗 (U+8AD7). Players use physical tiles. A logged-in GM writes the room. A player joins by code or link and can only read.

| Document | Purpose |
|---|---|
| [releases/v2.0.0.md](releases/v2.0.0.md) | Version 2 · Release 1: rooms, roles, login, what is kept, and where the code lives |
| [deployment.md](deployment.md) | End-to-end platform setup & deployment tutorial (Supabase, Google OAuth/SMTP, Cron, Cloudflare) |
| [../frontend/DEPLOY.md](../frontend/DEPLOY.md) | The website on Cloudflare Workers |
| [../backend/supabase/README.md](../backend/supabase/README.md) | The room row and the Edge Functions |
| [guide.md](guide.md) | Scoring, session behavior, and product decisions, with reference evidence distinguished from inference |
| [product.md](product.md) | Entry point to product rules |
| [features.md](features.md) | Implemented scorekeeper screens and interactions |
| [development.md](development.md) | Where to run the web client and the server |
| [TODO.md](TODO.md) | Staging setup, hosted acceptance, and completed UAT fixes |
| [../frontend/README.md](../frontend/README.md) | Web client, checks, and asset-generation commands |
| [../design-system/mjlum/MASTER.md](../design-system/mjlum/MASTER.md) | Adopted design system |
| [../design-system/mjlum/IMPLEMENTATION.md](../design-system/mjlum/IMPLEMENTATION.md) | Screen mapping and shared components |
| [ui-ux-pro-max-skill.md](ui-ux-pro-max-skill.md) | Design-skill installation background |

## Documentation language

Write documentation headings, explanations, and instructions in English. Keep the app's Chinese name, exact interface labels, preset names, and reference quotations when needed to identify them accurately, and provide an English explanation. The app interface remains Traditional Chinese (Hong Kong).

## Scope and evidence

Version 2 · Release 1 keeps Hong Kong Mahjong scoring inside a cloud game room. The website is the static export in [frontend/DEPLOY.md](../frontend/DEPLOY.md). The room row and Edge Functions are in [backend/supabase/README.md](../backend/supabase/README.md). All planned features and local UAT fixes are implemented on `uat`; hosted staging setup and acceptance testing are tracked in [TODO.md](TODO.md).

The guide distinguishes **MJLum product decisions**, **reference-demonstrated behavior**, and **unspecified behavior**. A release designation does not turn a proposed formula into reference evidence. Unsupported scoring combinations remain blocked.

## Keeping the release record

Cut `v2.0.0` only after the release is accepted. Documentation updates on `uat` do not create that tag and do not change the app version by themselves. The accepted app version is `2.0.0`, recorded in [releases/v2.0.0.md](releases/v2.0.0.md).
