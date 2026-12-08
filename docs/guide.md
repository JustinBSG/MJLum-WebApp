# MJLum scoring and session guide

This guide is the scoring source for **Version 2 · Release 1**. Implemented screens are in [features.md](features.md). Rooms, roles, login, and retention are in [releases/v2.0.0.md](releases/v2.0.0.md). This guide retains earlier video observations. Where an interface or history flow was originally marked unspecified, later product decisions and the feature guide describe the implemented behavior. The release record does not change scoring formulas or evidence labels.

The GitHub repository for this app is [MJLum](https://github.com/JustinBSG/MJLum).

This document records decided product direction and the demonstrated rules the scorekeeper uses. Where a flow, screen, or rule has not been specified yet, it is marked as **unspecified**. Those sections describe the intended topic only; they do not invent UI layout, control labels, or scoring rules.

Scoring, session, and settings behaviour that is marked **taken from the local reference** (reference-demonstrated) is established by that reference and should be followed. **MJLum product decisions** are decided for this app and must not be treated as reference-established fact. Behaviour that was not found in the reference and has not been decided is marked **unspecified** and must not be invented. This document does not copy a competitor UI. Ads that appear in the local reference are the reference app’s, not 麻雀諗 features.

How facts are labelled is in [`docs/README.md`](README.md). Where to run the client and the server is in [`docs/development.md`](development.md).

## Interface and rule terminology

The explanations in this guide are English. Original Traditional Chinese interface labels, preset names, and reference quotations are retained to make the evidence and app controls identifiable. They are not a request to translate the app interface.

| Original label | English meaning used in this guide |
|---|---|
| 麻雀諗 | MJLum, the app name |
| 食糊 / 食糊玩家 | Win / winning player |
| 自摸 / 出銃者 | Self-draw / discarder |
| 全銃 / 半銃 | Full-discard / half-discard payment |
| 詐糊 / 詐糊賠位自摸 | False win / compensate opponents at the self-draw amount |
| 包付 / 出銃者包自摸 / 出銃者包輸 | Liability payment / named payer covers self-draw / named payer covers the ordinary win |
| 一炮多響 | Multiple winners on one discard |
| 番數 / 起糊 / 滿糊 | Fan value / minimum winning fan / capped fan |
| 食糊分數 / 自摸分數 / 自摸倍數 | Ordinary-win amount / self-draw total / self-draw multiplier |
| 流局 / 流局時過莊 | Drawn hand / pass dealer on a drawn hand |
| 莊 / 連莊 / 留莊 / 過莊 | Dealer / consecutive dealership / retain dealer / pass dealer |
| 圈風 / 局數 / 牌局進度 | Circle and wind / hand count / session progress |
| 彩池 / 贏取Jackpot / 平分Jackpot | Pool / claim the pool / split the pool |
| 尚未分配 / 未有資料 | Unallocated / no data |
| 牌桌 / 現時賽果 / 找數 | Table / Current Scores / Settlement |
| 玩法設定 / 新牌局 / 詳細紀錄 | Rules Setup / New Session / Detailed History |
| 事件 / 分數 / 綜合 | Events / Scores / Combined |
| 食糊率 / 自摸率 / 出銃率 | Win rate / self-draw rate / discard-loss rate |
| 平均番數 / 平均出銃番數 | Average winning fan / average fan conceded on winning discards |
| 食糊王 / 自摸王 / 出銃王 | Most wins / most self-draws / most winning discards conceded |
| 大牌王 / 細牌王 / 冧莊王 / 陪跑員 | Highest average fan / lowest average fan / longest retained dealership / supporting player |
| 進攻 / 牌力 / 防守 | Attack / hand strength / defense |
| 擲骰 / 自家 / 下家 / 對家 / 上家 | Roll dice / own seat / next seat / opposite seat / previous seat |

Preset names such as 3番4, 二五雞, 五一, 一二蚊, 半辣上, and 辣辣上 are retained as identifiers. Their score tables, rather than an inferred English name, define their behavior. Wind examples use 東 (East), 南 (South), 西 (West), and 北 (North).

## What the app is for

麻雀諗 is a table scorekeeper for in-person Hong Kong Mahjong. It is not a tile game: it does not deal, draw, or display a playable wall of tiles, and it is not meant to replace physical tiles at the table.

Players use the website to keep and show scores during a live game. The open game, past games, and that room's rules live in one cloud room, as recorded in [releases/v2.0.0.md](releases/v2.0.0.md).

## Decided product direction

The following points are decided for Version 2 · Release 1:

- The scorekeeper is a website. Cloudflare Workers serves the static export. Supabase holds the room.
- The app has no ads.
- The UI/UX is distinct, and is not a copy of the existing iPhone app 麻將計數機.
- The adopted interface is in [the design system](../design-system/mjlum/MASTER.md) and [current features](features.md).
- The UI language and locale is Traditional Chinese — Hong Kong only.
- A GM and a player both log in, with a Google account or an email verification code. The email code follows Travel Bill Splitting: 6 digits, a 10-minute lifetime (600 seconds), a 60-second resend cooldown, and an Auth cap of 30 emails per hour. The same email is one account. The user enters their name on the first login only, and the logo is set at the same time. The default logo is the first user-perceived character of the account name, including a multi-code-point emoji (the first Unicode extended grapheme cluster). A later login does not ask again. A room does not ask for an account name, and seats use only the account name. The account name may use any characters or emoji, and its length is under 20. Account settings are reached by a button on the room-list page. There the user adjusts only their own account: that name, the logo, rename, and delete account. Rename is only the later change of the account name. It does not rename a room, a session title, or a rule-setup name. Delete account makes that account leave every joined game room and keeps the record of that account on those rooms. Change logo remains that later change. This record does not add upload, crop, or a second default. The creator of a game room sets the room name when creating the room. The name is required: a name that is empty after trim is rejected, with no generated default. Its length is under 20, and it may use any characters or emoji, the same rule as the account name. That name is `{room}` in the four notification emails. A room may have more than one GM and is not capped at two. It must keep at least one GM. A code or a share link joins a logged-in account as a player. The share link is `https://<site-origin>/join/<token>`. `<token>` is a long random share token for that room, not the 6-character room code. The 6-character room code (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`) remains the typed entry on the room list. A player can only read. A player can open game-room settings. Not all game-room settings are GM-only. A player can leave by themselves, and leave remains available to the player. In a player's view, GM-only controls are visible but greyed out and disabled. A player still cannot write scorekeeper records. Only a GM may edit records, and mid-session rule editing remains GM-only. Promote, demote, kick, the room-code controls (generate, replace, and close), and delete-the-room live on the game-room settings page. Only a GM can interact with them, under that same grey-and-disable rule. They are not on the old room-list setting page. Account settings stay on the room-list page. The room code, leave, kick, the idle zone, saves, the one-year keep, and the notification emails are recorded in the release record.
- Scoring includes the reference options whose formulas are recorded below, such as 半銃, 詐糊, 出銃者包自摸, 出銃者包輸, and Jackpot. Formulas that still have not been demonstrated remain unspecified and must not be invented. This release scores Hong Kong mahjong only. Utilities are statistics, titles, a radar chart, a dice utility, and fan-help.
- The room keeps the open game, past games, the points in those games, and that room's rules. It stands in for the Version 1 device. The code is not sent by email. The code alone does not open the room.
- After login, an account sees the rooms it has joined and its role in each one. With no joined rooms, that list shows nothing and the screen shows the create-room control and the enter-by-code control. Creating a room requires the creator's room name, then opens that room. A go back button returns to the list. For a still-signed-in session, skip login and reopen the previously open room unless that reopen is over 24 hours, then land on the room list. The 24 hours start at the last time this signed-in account entered that previously open room, including an auto-reopen. Elapsed time greater than 24 hours lands on the room list. A visit at exactly 24 hours still reopens. After a qualifying reopen, a new last-entered timestamp is written. The window is not re-tested in the middle of a visit already inside that room. If the signed-in session is gone, the login screen comes first. A closed or replaced link or code does not let a new account join.
- Scoring, session, and settings behavior follow the local reference where that behavior is established, as recorded in the sections below. Behavior that was not found in the reference remains unspecified.

## This release

Version 2 · Release 1 is the table scorekeeper on the web, inside a room. It keeps the scoring, session, settings, statistics, titles, radar chart, dice utility, and fan-help recorded below, including options whose formulas were not demonstrated. Those undemonstrated formulas stay **unspecified** and must not be invented. The interface does not copy the reference UI.

The product rules that apply are: no ads; a distinct UI; Traditional Chinese — Hong Kong only; a cloud room with a GM writer and read-only players; and Hong Kong Mahjong only. Room, login, and retention details are in [releases/v2.0.0.md](releases/v2.0.0.md).

## How screens and functions fit together

The scorekeeper screens are implemented. Their mapping is in [features.md](features.md) and [the design system](../design-system/mjlum/IMPLEMENTATION.md). Scoring behavior that was taken from the local reference is recorded below.

- **Scoreboard / table view:** 現時賽果 shows the current scores inside the room.
- **Session and scoring entry:** a GM starts or continues a game and records scoring events.
- **Settlement:** a view of current net session balances. 麻雀諗 shows those results and lets the players finish payment themselves (product decision). Details are in the Settlement section.
- **Statistics, titles, and radar chart:** session-wide statistics follow the local reference where that behaviour is established. Title-award rules, rate denominators, the 平均番數 formula, and the radar mapping are the 15 November 2026 麻雀諗 product decisions recorded below.
- **Dice utility and fan-help:** table utilities. Their established behaviour, the 麻雀諗 dice purpose, and the demonstrated 番數? text are recorded below. Viewers see a roll.
- **Room access:** both roles log in. The same email is one account. The user enters their name on the first login only, and the logo is set at the same time, as recorded above. After login, the account sees the rooms it has joined and its role in each one, and can create a new game room from that screen. Creating a room requires the creator's room name, then opens that room. A go back button returns to the list. A session that is still signed in skips login and reopens the previously open room on the 24-hour last-entered rule recorded above. A code or a share link joins that account as a player. The share link is `https://<site-origin>/join/<token>`, and `<token>` is a long random share token, not the 6-character room code. A share link requires login, then the name entry when this is the first login, then that room. A closed or replaced link or code does not let a new account join. A GM writes. A player reads. A player can open game-room settings. Not all game-room settings are GM-only. A player can leave by themselves, and leave remains available to the player. In a player's view, GM-only controls are visible but greyed out and disabled. A player still cannot write scorekeeper records. Only a GM may edit records, and mid-session rule editing remains GM-only. Promote, demote, kick, the room-code controls (generate, replace, and close), and delete-the-room live on the game-room settings page. Only a GM can interact with them, under that same grey-and-disable rule. They are not on the old room-list setting page. Account settings are a button on the room-list page. There is no separate result-card or settlement export.
- **Settings:** follow the local reference, as listed in the Settings section. The app itself is ad-free (this is a product rule, not an optional setting), and the UI language and locale is Traditional Chinese — Hong Kong only.
- **History:** the room keeps the open game and past games. The screens that browse them are in the feature guide.

No wireframes or component list are specified in this document on purpose. The visual style is the design system.

## How to use it

Intended use, at a high level:

1. People play Hong Kong Mahjong in person with physical tiles.
2. A GM keeps the table's scores in 麻雀諗. The GM enters who won, the fan value, and how the win happened; the app applies the chosen score table. A logged-in player can read the same room.

Screen layout for the scorekeeper is the implemented interface in [features.md](features.md). After login, the account sees the rooms it has joined, with a control to create a game room and a control to enter one by code. Creating a room requires the creator's room name, then opens that room, and a go back button returns to the list. A session that is still signed in skips login and reopens the previously open room on the 24-hour last-entered rule recorded above.

## Platforms

This release is the website. How to run it and how it is deployed are in [`docs/development.md`](development.md) and [frontend/DEPLOY.md](../frontend/DEPLOY.md).

## Language and locale

The UI language and locale is Traditional Chinese — Hong Kong only. Other languages and locales are not in scope unless later decided.

## Devices at the table

Several browsers can open one room. A room may have more than one GM and is not capped at two. A GM writes. A player reads. Seats use only the account name. The login is the account.

## History and storage

The room keeps the open game, past games, and that room's rules for one year from when the room is created. A GM deletes the whole room by clicking delete. Delete-the-room lives on the game-room settings page. Only a GM can interact with it. In a player's view it is visible but greyed out and disabled. It is not on the old room-list setting page. Clearing that room's game history in the database is the GM-only control 清除牌局紀錄 on the same game-room settings page. It is not 清除現局並開新局, and it is not deleting the room. 清除牌局紀錄 stays GM-only. Delete-the-room now lives on that page with it, so the earlier tension is resolved. Joined players are told as well as the GMs. Closing the room code leaves the games in place. Version 1 stays the local offline app and does not use the game room. Those rules, including the notification wording, are in [releases/v2.0.0.md](releases/v2.0.0.md). Until the cloud room is bound, the browser preview is an in-memory copy and a refresh clears it.

**Taken from the local reference:** during a session, the app keeps running net balances, a chronological hand/event ledger, and accumulated session statistics. The ledger can emphasize events, score changes, or a combined view, and can be shown in forward or reverse order.

Past games for the room are the archived sessions. Statistic formulas are the 15 November 2026 decisions recorded below.

## UI/UX design process

All UI/UX should be designed by AI. AI should follow this guide to design the most user-friendly UI/UX, and should use https://github.com/nextlevelbuilder/ui-ux-pro-max-skill to assist generation.

This is a design-process decision only. This document does not include screen designs, wireframes, or a visual style, and those should not be invented here.

## Scoring and session flow

Scoring and session behavior follow the local reference where that behavior is established. Names such as 全銃, 自摸, and 流局 below are rule and behavior names, not a UI to copy. Screen layout remains **unspecified** and is left to later AI design.

The app is a table scorekeeper: people play in person and agree each hand’s result. The recorder enters who won, the fan value, and how the win happened. The app applies the chosen score table, previews the calculated hand score and total, and on confirm updates the winner and paying players together and records the hand. It does not read tiles or decide whether a hand is legal.

Three numbers are distinct:

- **Fan (番 / 番數):** the scoring level entered for a winning hand.
- **Hand score (食糊分數 / 自摸分數):** the amount the selected rules assign to that result.
- **Running balance:** the player’s accumulated net result across recorded hands.

Amount editing that is established is in **rule setup** (ordinary-win amounts in the fan table). At hand entry, the user reviews the preview and confirms.

**MJLum product decision (3 December 2026).** There is no in-entry override of the calculated total. The user does not type over 總分 while entering a hand. Amount edits stay in rule setup. This is a 麻雀諗 product choice. It is not a reference-established scoring formula.

### Rules, presets, and custom setups

**Taken from the local reference:**

- Rules can be chosen from Hong Kong presets or created as a named custom setup. A custom setup can be saved for reuse, or used once without saving. The demonstrated default custom name is 新玩法.
- Visible Hong Kong preset families include 3番4, 二五雞, 五一, and 一二蚊, each in 半辣上 and 辣辣上 forms, plus a three-player 3番4 半辣上 variant. Their meaning is the visible start and cap amounts and score tables, not an extra invented formula. Different presets can share a starting amount but differ later in the table; the whole table should be inspected. The visible summaries use 全銃. The list of presets may continue beyond what was captured.

Visible Hong Kong preset minimum and cap amounts:

| Preset | Minimum shown | Amount at minimum | Cap shown | Amount at cap |
|---|---:|---:|---:|---:|
| 3番4 半辣上 | 3 fan | 4 | 8 fan | 32 |
| 3番4 辣辣上 | 3 fan | 4 | 8 fan | 128 |
| 二五雞 半辣上 | 3 fan | 8 | 8 fan | 64 |
| 二五雞 辣辣上 | 3 fan | 8 | 8 fan | 256 |
| 五一 半辣上 | 3 fan | 16 | 8 fan | 128 |
| 五一 辣辣上 | 3 fan | 16 | 8 fan | 512 |
| 一二蚊 半辣上 | 3 fan | 32 | 8 fan | 256 |
| 一二蚊 辣辣上 | 3 fan | 32 | 8 fan | 1024 |
| 3番4 半辣上（三人） | 3 fan | 3 | 8 fan | 24 |

Opened Hong Kong preset tables are recorded below. A typed cell is kept. Switching back to four players rebuilds that preset’s own table.

**一二蚊辣辣上**, opened for 3–8. Self-draw totals are ×1.50. Fans 9–13 continue `S(f) = 32 × 2^(f−3)`: 2048, 4096, 8192, 16384, 32768. That continuation is an extension of the opened table, not a filmed 9–13 hand. Fan 14 and above stay empty.

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 32 | 48 |
| 4 | 64 | 96 |
| 5 | 128 | 192 |
| 6 | 256 | 384 |
| 7 | 512 | 768 |
| 8 | 1024 | 1536 |

**3番4 半辣上（三人）**, opened for 3–8 at ×1.50. The self-draw total is 1.5S, split across the two opponents. Fans 9–13 continue the two-fan doubling from fan 4 = 6 and fan 5 = 9: 36, 48, 72, 96, 144. That continuation is an extension of the opened table, not a filmed 9–13 hand. Fan 14 and above stay empty. This preset does not use the 3番4辣辣上 three-player ×4/3.

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 3 | 4.5 |
| 4 | 6 | 9 |
| 5 | 9 | 13.5 |
| 6 | 12 | 18 |
| 7 | 18 | 27 |
| 8 | 24 | 36 |

Two 辣辣上 tables were recorded first, for the range then on screen.

**五一辣辣上**, after 滿糊 was extended from the default 8 to 13 (the range control sat at its right-hand end at 13; no higher cap was shown). 自摸分數 is labelled ×1.50:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 16 | 24 |
| 4 | 32 | 48 |
| 5 | 64 | 96 |
| 6 | 128 | 192 |
| 7 | 256 | 384 |
| 8 | 512 | 768 |
| 9 | 1024 | 1536 |
| 10 | 2048 | 3072 |
| 11 | 4096 | 6144 |
| 12 | 8192 | 12288 |
| 13 | 16384 | 24576 |

**二五雞辣辣上**, with the default 3–8 range:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 8 | 12 |
| 4 | 16 | 24 |
| 5 | 32 | 48 |
| 6 | 64 | 96 |
| 7 | 128 | 192 |
| 8 | 256 | 384 |

**3番4辣辣上**, with the default 3–8 range:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 4 | 6 |
| 4 | 8 | 12 |
| 5 | 16 | 24 |
| 6 | 32 | 48 |
| 7 | 64 | 96 |
| 8 | 128 | 192 |

With sliders at 1番起糊 / 13番滿糊, the same doubling continued. Demonstrated additional rows include 1: 1/1.5, 2: 2/3, and 6–13: 32/48 through 4096/6144 (13: 4096/6144). With 起糊 at 0 (leftmost), a 0-fan row 0.5/0.75 was shown, then 1: 1/1.5, 2: 2/3, 3: 4/6.

The following **半辣上** tables were opened through 13 (滿糊 at the right-hand end). Self-draw totals are the ordinary amount × 1.50 unless a different 自摸倍數 is set.

**3番4 半辣上** (3–13):

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 4 | 6 |
| 4 | 8 | 12 |
| 5 | 12 | 18 |
| 6 | 16 | 24 |
| 7 | 24 | 36 |
| 8 | 32 | 48 |
| 9 | 48 | 72 |
| 10 | 64 | 96 |
| 11 | 96 | 144 |
| 12 | 128 | 192 |
| 13 | 192 | 288 |

**二五雞 半辣上** (3–13):

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 8 | 12 |
| 4 | 16 | 24 |
| 5 | 24 | 36 |
| 6 | 32 | 48 |
| 7 | 48 | 72 |
| 8 | 64 | 96 |
| 9 | 96 | 144 |
| 10 | 128 | 192 |
| 11 | 192 | 288 |
| 12 | 256 | 384 |
| 13 | 384 | 576 |

**五一 半辣上** (3–13):

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 16 | 24 |
| 4 | 32 | 48 |
| 5 | 48 | 72 |
| 6 | 64 | 96 |
| 7 | 96 | 144 |
| 8 | 128 | 192 |
| 9 | 192 | 288 |
| 10 | 256 | 384 |
| 11 | 384 | 576 |
| 12 | 512 | 768 |
| 13 | 768 | 1152 |

**一二蚊 半辣上**, default 3起 / 8滿: 3: 32/48, 4: 64/96, 5: 96/144, 6: 128/192, and fan 8 peeked as 256/384. With sliders at 0起 / 13滿:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 0 | 4 | 6 |
| 1 | 8 | 12 |
| 2 | 16 | 24 |
| 3 | 32 | 48 |
| 4 | 64 | 96 |
| 5 | 96 | 144 |
| 6 | 128 | 192 |
| 7 | 192 | 288 |
| 8 | 256 | 384 |
| 9 | 384 | 576 |
| 10 | 512 | 768 |
| 11 | 768 | 1152 |
| 12 | 1024 | 1536 |
| 13 | 1536 | 2304 |

A saved custom setup can be deleted: the reference asks 確定刪除嗎?, and after confirmation the custom list can show 未有自訂玩法. Adding a custom setup (增加玩法) creates another 新玩法. The default custom table starts at 3番起糊 with ordinary-win amount 4 and 8番滿糊, doubling each fan (3: 4/6, 4: 8/12, 5: 16/24, 6: 32/48). Extending 滿糊 to 13 kept doubling through 13: 4096/6144. Ordinary-win cells are individually editable; the matching 自摸分數 updates to ×1.50 of that cell. Editing one fan does not automatically recalculate later fans: after raising fans 3–6, fan 7 stayed 64/96, so 6 and 7 tied. That unsaved custom was then abandoned (放棄設定嗎? confirmed), returning to 未有自訂玩法. After configuration, 儲存此玩法嗎？ offers 取消, 直接使用, or 儲存; a saved setup appears under 自訂玩法.

### Player count and payment mode

**Taken from the local reference:**

- Player count is a format choice of four-player (四人麻雀) or three-player (三人麻雀), and is separate from how many people are on the session roster. Only four-player scoring was fully demonstrated.
- Payment modes in the reference include 全銃 and 半銃. Under demonstrated 全銃, an ordinary discard win transfers only the configured ordinary-win amount from the discarder to the winner; the other seated players are unchanged for that hand.
- Under demonstrated four-player 半銃, with 出銃者包自摸 and 出銃者包輸 off, an ordinary discard win is split as follows, where F is the ordinary-win amount (食糊分數) for the entered fan: the winner receives F; the discarder (出銃者) pays F/2; each of the other two losers pays F/4. In the demonstrated hands the dealer did not pay a different amount from the other non-discarder.

Demonstrated 11-fan 半銃 ordinary win, F = 4096, 出銃者 d. a was dealer (西圈西風) and paid the same 1024 as c, not double:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 9716 | 8692 | −1024 |
| b | 10404 | 14500 | +4096 |
| c | 8428 | 7404 | −1024 |
| d | −28548 | −30596 | −2048 |

Demonstrated 4-fan 半銃 ordinary win, F = 32, 出銃者 d:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 8692 | 8684 | −8 |
| b | 14500 | 14532 | +32 |
| c | 7404 | 7396 | −8 |
| d | −30596 | −30612 | −16 |

When F is not divisible by 4, the same split is used with decimals; there is no integer rounding. Demonstrated 3番 ordinary discard after 食糊分數 was edited 16 → 15, 出銃者 c, winner d, footer 總分 15:

| Player | Change |
|---|---:|
| a | −3.75 |
| b | −3.75 |
| c (出銃者) | −7.5 |
| d (winner) | +15 |

A later four-player 半銃 self-draw of 12 fan matched the already-recorded self-draw rule (winner total = ordinary amount × 1.50; each of the three opponents pays one third). 12-fan amounts: 8192 × 1.50 = 12288 total; each of a, b, and c paid 4096; d received 12288.

**Taken from the local reference (three-player):** a 3番4辣辣上 setup used as 三人麻雀, 全銃, 自摸倍數 ×1.33, had settings rows 3: 3/4, 4: 6/8, 5: 12/16, 6: 24/32. Fan 7 was not scrolled into view; fan 8 was peeked and then confirmed in play as 96/128.

Demonstrated three-player settlements:

- 3番, 出銃者 c, 總分 3: a +3, b 0, c −3, a 莊, 東圈南風.
- Then a 3番 自摸 (total 4; each of the other two paid 2): a +1, b −2, c +1, b 莊, 東圈西風.
- Then 4番 自摸, footer 6 × 1.33 = 8 (self-draw total equals F × 4/3; each of the two opponents paid 4): a −3, b +6, c −3, b 莊 with 連1, 東圈西風.

**MJLum product decision (16 November 2026).** Three-player 詐糊, 包自摸, and 包輸 use that setup’s own S and m. Three players are not forced to 4/3. 詐糊 with 賠位自摸 off: the offender pays 2S and each of the other two receives S. With 賠位自摸 on, those amounts are mS. 包自摸 pays mS from one named player and counts as 自摸. 包輸 pays S from one named player and counts as that player’s 出銃. The third player pays 0. 出銃者包自摸 and 出銃者包輸 cannot be on together, and neither combines with 一炮多響. Switching 二五雞, 五一, 一二蚊, or another four-player preset to three players keeps that preset’s S and m; a self-draw total is split across the two opponents. Only 3番4辣辣上 replaces the table and uses 4/3. On a 半銃 table, 包付 replaces the 半銃 split: 包自摸 pays mS from the named player, 包輸 pays S from the named player, and every other player pays 0. The same amounts apply to three and four players. The hand screen states that liability payment replaces the half-discard split (本手包付，半銃分攤不適用).

### Fan range and the score table

**Taken from the local reference:**

- Fan range has a minimum winning threshold (起糊) and a cap (滿糊). A two-handle range control is used in the reference. 起糊 can be moved to 0 (leftmost). 滿糊 was moved from 8 through 10 to 13, where the control sat at its right-hand end. No 14番 row and no cap above 13 were shown in the reference. No out-of-range typed fan entry was demonstrated (editing 食糊分數 16 → 15 is an ordinary-win cell edit, not an out-of-range fan).
- Ordinary-win amounts (食糊分數) are entered per fan level in the rules.
- Self-draw amounts (自摸分數) are derived as ordinary amount × the current 自摸倍數, and that figure is the winner’s **total** gain. The demonstrated default multiplier is ×1.50. The multiplier is editable: tapping the (×1.50) chip opens a 自摸倍數 dialog (value 1.5, keypad). Changing it to 2 made the chip (×2.00) and updated the 自摸 column (demonstrated 1: 1/2, 2: 2/4, 3: 4/8, 4: 8/16 on that table). In four-player self-draw, each of the three opponents pays one third of the winner’s total. A later 5番 自摸 at ×2.00 had footer 16 × 2.00 = 32; d +32; a, b, and c each −10.67 (32/3 shown to two decimals).
- Those table values belong to a given rules setup, not a single universal Hong Kong table.

The main demonstrated custom table, with minimum 3 and cap 10:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 4 | 6 |
| 4 | 8 | 12 |
| 5 | 16 | 24 |
| 6 | 32 | 48 |
| 7 | 64 | 96 |
| 8 | 128 | 192 |
| 9 | 256 | 384 |
| 10 | 512 | 768 |

Example of the self-draw derivation: 512 × 1.50 = 768 total; 256 paid by each of the three opponents.

**MJLum product decision (16 November 2026).** 滿糊 may be set above 13. A declared fan above 滿糊 scores at the 滿糊 amount. If 滿糊 itself is set to 14 or higher, that fan’s cell must be filled before the session can start; the screen names the empty fans. Do not fill fan 14 from the previous cell, and do not keep doubling a 辣辣上 table past 13 unless the user typed the amount. Fans 9–13 are filled only for 一二蚊辣辣上 and 3番4半辣上（三人）, as recorded above. A three-player self-draw total is split across the two opponents.

**MJLum product decision (3 December 2026).** Research did not find an official Hong Kong mahjong table for fan rows above the demonstrated cap. The 16 November 2026 rule stands: do not invent those amounts; the user fills any empty cells; the screen names the empty fans.

The board and 找數 show at most two decimal places, half away from zero. 4.5 stays 4.5. −32/3 shows ≈−10.67. −10.665 shows −10.67. Tapping a score shows the exact fraction. The rounded text is not written back into the ledger. A jackpot of 200 split three ways stores 200/3 each.

### Jackpot

**Taken from the local reference:** Jackpot is an optional shared pool. When it is enabled, the rules specify how much each player contributes to the pool on a drawn hand.

In an opened 五一辣辣上 rule setup, Jackpot 啟用 was off by default. Turning it on reveals 流局時每位玩家須付彩池, which started at 0 and is editable. A typed 010 was used as 10.

**流局 contribution.** After a first confirmed 流局 with contribution 10, each of the four paid 10, Jackpot went 0 → 40, and 莊/圈風 advanced because 流局時過莊 was on (board a 24562.25, b 24562.25, c 24430.5, d −73595, 東圈西風, a 莊, following a prior 詐糊 settlement). A second 流局 put another −10 on everyone and left the pool at 80 (ledger 南 and 西 rows all −10). A later session with the same contribution and 過莊 on went from 東圈東風 / d 莊, Jackpot 0, after stacked 流局, to 東圈北風 / b 莊, all four −30, Jackpot 120.

**贏取Jackpot.** 食糊! has a 贏取Jackpot toggle. A 13番 自摸 with it on, pool 80, showed footer 16384 × 1.50 + Jackpot 80 = 總分 24656. Ledger 北: a, b, and c each −8192; d +24656. 8192 = 24576/3; the 80 comes from the pool, not from the other players. After confirm, that award path emptied the pool. No separate withdraw control was shown besides this toggle and 平分Jackpot.

**平分Jackpot.** Tapping the on-board Jackpot amount opens 請選擇 → 平分Jackpot → 平分給哪些玩家？ (在位玩家), then confirm. The control is available for a three-player table as well as a four-player table. Demonstrated all-four split: all four were −50, Jackpot 200, 南圈南風, c 莊; after confirm, all four were 0, Jackpot 0, same 莊 and 圈風 (200/4 = 50 each). A three-player split of 200 is 200/3 each.

This release includes Jackpot as a visible option.

**MJLum product decision:** 平分Jackpot gives the whole current pool to one or more players who are sitting now. Nobody selected cannot confirm. Someone who has left the table is not a recipient. Taking only part of the pool is not in this scope. 找數 shows the pool remainder and marks a non-zero pool 尚未分配. It does not list transfers.

### Dealer, wind, and session progress

**Taken from the local reference:**

- Tracking dealer and circle/wind progress is an optional rules setting, independent of the point table. When it is on, a further setting controls whether the dealer passes on a drawn hand (流局時過莊).
- When 流局時過莊 is on, a recorded 流局 advances 莊 and 圈風. If Jackpot is off, balances are unchanged by the draw itself; if Jackpot is on, the contribution is applied as recorded above.
- When 流局時過莊 is off (紀錄莊家及圈風 still on), a confirmed 流局 leaves 莊 and 圈風 put. The dealer badge changes from a plain 莊 (no number) to 冧1, 冧2, 冧3, 冧4, and later 冧5 in the demonstration, using 冧 (U+51A7). Starting board: d 莊, 東圈東風, all scores 0. After those 流局, d remained dealer, 東圈東風 stayed, and scores stayed 0 (Jackpot was off). 詳細紀錄 (分數 tab) stayed in 東圈1 with 0 point rows. Opening 食糊! and cancelling it did not increment 冧.
- A dealer win causes 連莊. A demonstrated sequence showed d 連1 → 連2 → 連3. In another demonstration, d stayed 莊 into 南圈東風 after winning as 北 莊. A three-player dealer 自摸 left b 莊 with 連1 and the same 圈風. A non-dealer win passes 莊 (see the three-player 3番 自摸, and a dealer 詐糊 that caused 過莊: 東圈南風, c 莊).
- A dealer can be selected manually. When doing so, a consecutive-dealer count (連莊) can be reset, and circle/wind counting can be restarted, as separate choices.
- Session progress can be shown as circle/wind (for example 東圈東風) or as a hand count. The session can also show the active rules name, start date, and hand count (for example 玩法, 開始日期, 總局數, 牌局進度, and 進度顯示方式 圈風 or 局數). A consecutive-dealer mark (連N) can appear on the dealer tile after a consecutive dealer win; 連1 was shown. 冧X is the drawn-hand badge when 流局時過莊 is off; it is not the same mark as 連N.
- Mid-session rule values can be inspected, and they can be edited for later hands. The 3 December 2026 decision below records that edit. Already-recorded hands keep the rules they were played under.

**MJLum product decision (16 November 2026).** An older hand can be revised after the rules have changed when every later row has a replayable action and the rules used for that hand were stored. Later hands keep their own rules. If a later row cannot be replayed, the edit is blocked and the message names that row.

**MJLum product decision (3 December 2026).** This follows Version 1. Later rows that have a stored action are replayed. A later row that cannot be replayed blocks the edit, and the message names that row.

**MJLum product decision (3 December 2026).** Mid-session rule editing follows Version 1. Mid-session rule values can be inspected, and they can be edited for later hands. The in-session control is 改下一手玩法. Confirming a setup stages the rules for the next confirmed win or 流局 (`stageRules` / `applyPendingRules` behaviour). Already-recorded hands keep the old rules. A seat-count change is refused (進行中的牌局不能改人數). 調分 and other non-hand actions do not apply the staged rules; they wait for the next confirmed win or 流局. In a game room, only a GM can make that edit, because only a GM may edit records. This matches the 16 November / 3 December rule above: an older hand can be revised after the rules have changed when later rows are replayable, and later hands keep their own rules.

### Seats, roster, and substitution

**Taken from the local reference:**

- A session has a live table of active seats (four in the demonstrated four-player game) and a separate roster that may include additional people.
- Each seated player has a name, an identifying avatar, and a running net balance starting at 0. A name is required before that player can be confirmed.
- A further person can be added to the roster without adding another live seat, then substituted into a seat. The departing player’s balances and history stay with that person and still count in settlement. The substitute starts that seat at 0 and does not inherit the previous occupant’s result. Players not currently seated do not pay for later hands.

**MJLum product decision (16 November 2026).** The roster has no maximum size. Three or four players sit; everyone else is a reserve. Only players sitting now can receive a jackpot split.

**MJLum product decision (3 December 2026).** 莊 stays with the person. A seat swap only exchanges who sits where. This follows Version 1.

**MJLum product decision (3 December 2026).** If an account leaves the room, that account is removed from the seat, moved to the idle zone, and keeps all of their data. The idle zone remains the existing 未入座玩家 area, with the existing 未入座 presentation and 累積分數 (accumulated balance). In Version 2 each of those cards also shows a leave-or-stay room-membership status. The leave label is 已離開: the account has left the game room (removed from the seat, moved here, data kept). A stay-in-room status exists in addition to 已離開. The stay-in-room label is 未離開. The pair is 已離開 / 未離開, shown next to the existing 未入座 / 未入座玩家 presentation.

**MJLum product decision (3 December 2026).** Money can be attributed separately for a substitute, and playing statistics stay with that person. When a player who was originally not in the game joins, and one of the players who is in the game leaves, the substitution control has two options. (a) The record and points are inherited by the newly joined player. (b) Split the points and continue the game: the departing player's existing balances, history, and playing statistics stay with that person and still count in settlement; the incoming player starts that seat at 0; later hands are attributed separately, and playing statistics stay with each person. Option (b) is the already-decided separate attribution, and it matches the reference-demonstrated default recorded above. Option (a) is an additional 麻雀諗 choice at substitution time. Do not add a third option. This record does not add button labels.

### Starting a session and starting a new session

**Taken from the local reference:**

- A first session begins with rules selection, then seats. If a session is already open, starting a new session is distinct from recording the next hand.
- Starting a new session can offer, independently, to reuse the current players and/or the current rules. With both reuse options off, the flow returns to rules selection and empty seats.

**MJLum product decision (3 December 2026).** Finishing a game follows Version 1. 作廢, 完成, and 新牌局 archive the game. On the home screen, 清除現局並開新局 deletes the open game without archiving it. 刪除 removes a past game. An in-progress game cannot be deleted. The pool is carried into the next game only with an explicit 轉入新局. It is not carried silently. This confirms the 15 November 2026 rule that a non-zero pool is not carried silently.

**MJLum product decision (3 December 2026).** A session may have a user-chosen 牌局名稱, distinct from the rules name and the start date. On the 牌局 panel, the field is 牌局名稱 and the control is 儲存名稱. An empty saved title clears the name. The history-list heading uses that title when it is non-empty, and otherwise the start time. A session can be paused with 暫停 and resumed with 繼續牌局. Pause is a session status (暫停). It is not 作廢, 完成, 新牌局, or 清除現局並開新局.

The on-state behavior of the 新牌局 reuse options, including reserve players and seats, is already recorded under Unanswered questions (15 November 2026, with the 3 December 2026 轉入新局 confirmation) and is not unspecified.

**MJLum product decision (3 December 2026).** Browsing a previous session after a new one starts is scoped to the game room. It is not a device-local home list. After 新牌局 archives the current game and opens the next one in the same room, the live table stays on the new open session. Inside that room, a 牌局紀錄 control in the 更多 menu, with the other session utilities, opens this room's session list. It is not on the account room-list page, and it is not on the game-room settings page. 清除牌局紀錄 stays the separate GM-only clear-history control on game-room settings. 詳細紀錄 remains the ledger of the session that is open now.

The 牌局紀錄 screen lists the open session first, when there is one, then this room's past games, newest first. If the list is empty, it shows 未有牌局. Each row heading uses that session's 牌局名稱 when it is non-empty, and otherwise the start time. Each row shows 玩法 / 狀態 and 玩家 / 累積分數. 狀態 uses the existing Version 1 labels: 進行中, 暫停, 完成, and 作廢. 查看牌局明細 opens that session's ledger on the same screen. A back control returns to the current open session in the room. Opening a previous session's ledger does not switch the live table to that session.

On the ledger, 順序 / 倒序 and 事件 / 分數 / 綜合 are the same on-screen display as in-session history: defaults 順序 and 事件, screen state only, not a saved preference. Both a GM and a player can open 牌局紀錄 and 查看牌局明細. A player still cannot write scorekeeper records. 繼續牌局 and 刪除 sit on that session's detail, with the ledger. 繼續牌局 is hidden when that session's status is 作廢. If another session is already open, 繼續牌局 is refused with 請先完成現時牌局. After 新牌局, that refusal applies. 刪除 removes a past game. 刪除 on the open in-progress session is refused with 進行中的牌局不能刪除. Only a GM can use 繼續牌局 and 刪除. In a player's view those controls are visible but greyed out and disabled, except where 繼續牌局 is hidden for 作廢. 繼續牌局 remains a session-status control, not a finish action. On the open session, 暫停 and 繼續牌局 keep their already-recorded meaning. A game archived by 新牌局 does not get a new session-status label. 狀態 stays the session's existing label.

### Score entry types

**Taken from the local reference:**

- **Ordinary win from a discard:** select the winner, the fan value, and the discarder (出銃者); review the calculated hand score and total; confirm. In the demonstrated custom table, a 5-fan ordinary win transfers 16 from the discarder only; the other seated players are unchanged for that hand. Demonstrated result: player c wins 5 fan from player b; b changes from −256 to −272; c changes from −240 to −224; a and d do not change for that hand.
- **Self-draw (自摸):** the same entry, with self-draw chosen instead of another player as the payer. The preview shows the fan amount, the self-draw multiplier, and the winner’s total gain. Demonstrated 10-fan self-draw from an all-zero table: 512 × 1.50 = 768 total; after confirmation, a is +768 and b, c, and d each pay 256. A later seated-only example also showed a self-draw worth 24 total costing each of the three seated opponents 8; a player who had left the table did not pay.
- **Multiple winners on one discard (一炮多響):** more than one player can win from the same discard, recorded together as one hand, with up to three winners in the demonstrated flow. Each additional winner has their own fan value; the same discarder pays. The demonstrated result matched each winner’s ordinary-win amount, with the discarder’s loss equal to the sum of those amounts:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 752 | 880 | +128 |
| b | −272 | −660 | −388 |
| c | −224 | −220 | +4 |
| d | −256 | 0 | +256 |

Total received 128 + 4 + 256 = 388, matching b’s loss. The increments correspond to the configured 8-fan, 3-fan, and 9-fan ordinary-win amounts.

A later four-player 半銃 一炮多響 hand used a different split. Winners were d at 7 fan (F1 = 256) and b at 6 fan (F2 = 128), 出銃者 c, other loser a. The entry preview for the then-selected winner d showed 7番分數 256 and 總分 224 (that selected winner’s net, not a raw sum of the two ordinary amounts). After confirmation:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 11876 | 11780 | −96 |
| b | 12388 | 12452 | +64 |
| c | 10684 | 10492 | −192 |
| d | −34948 | −34724 | +224 |

This matches: the discarder pays (F1 + F2) / 2 = 192; the other loser pays (F1 + F2) / 4 = 96; each winner’s net is their own ordinary amount minus a quarter of the other winner’s ordinary amount (256 − 32 = 224, and 128 − 64 = 64). The entry can add a second winner, and tapping a winner sets that winner’s fan.

- **False-win (詐糊):** a false or invalid win option in the entry. A related toggle, 詐糊賠位自摸, was shown.

Demonstrated 13-fan 詐糊, with 詐糊賠位自摸 off. The preview footer showed 13番分數 詐糊 −16384 ×3 and 總分 −49152. After confirmation, the false-win player d paid 16384 to each of a, b, and c:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 116 | 16500 | +16384 |
| b | 488 | 16872 | +16384 |
| c | −508 | 15876 | +16384 |
| d | −96 | −49248 | −49152 |

詐糊賠位自摸 on was later confirmed. 詐糊番數 13, footer −16384 × 1.50 × 3 = 總分 −73728. Stable board from a session that already had decimal 半銃 scores: a 24572.25, b 24572.25, c 24440.5, d −73585 (each of a, b, and c received 24576). The false-win dealer d also caused 過莊: 東圈南風, c 莊.

- **Special payer options (出銃者包自摸 and 出銃者包輸):** two distinct toggles, now confirmed on a stable board, continuing from the F = 15 半銃 board (a −3.75, b −3.75, c −7.5, d +15).
  - 出銃者包自摸 on, 5番, 出銃者 c, footer 64 × 1.50 = 總分 96. Stable board: a −3.75, b −3.75, c −103.5, d +111 (only c paid 96). After these hands, statistics showed d with 3 食糊 and 1 自摸, so the 包自摸 hand counted as 自摸.
  - 出銃者包輸 on (包自摸 off), 4番, 出銃者 c, footer 總分 32. Stable board: a −3.75, b −3.75, c −135.5, d +143 (only c paid 32).
- **Drawn hand (流局):** used when a hand ends without a winner and should still be recorded as session progress, after confirmation. Dealer and wind behaviour depends on 流局時過莊, and pool behaviour depends on Jackpot, as recorded in the Dealer and Jackpot sections.

After confirmation, running totals, session progress, statistics, and the hand history update.

This release includes 詐糊, 出銃者包自摸, and 出銃者包輸 as visible options. Confirmed settlements for 詐糊賠位自摸 off and on, 出銃者包自摸, and 出銃者包輸 are now recorded. Three-player amounts are in the Player count section. A 詐糊 does not count as 食糊, 自摸, or 出銃.

**例牌** records a normal win at the current 滿糊 amount. It still needs a winner and either 自摸 or a discarder. It does not add a second multiplier, and it is not a 流局. 例牌 with 詐糊 or 一炮多響 is refused.

**MJLum product decision (16 November 2026).** 相沖 is not in this release, and there is no automatic 相沖 payout. 調分 stays a separate correction of one player's balance. It stores a reason and does not change 食糊, 莊, 圈風, or the pool. It is not a 相沖 settlement, because a transfer between players has to record who gains and who loses in the same entry, with the amounts adding to 0. A later manual 相沖 would submit every related player's plus and minus together and reject an entry that does not total 0.

**MJLum product decision (16 November 2026).** 半銃 combined with 包自摸 or 包輸 keeps the full 包 amount. The named payer pays mS or S, and the other players pay 0. There is no extra 半銃 share.

**MJLum product decision (16 November 2026).** 包自摸 or 包輸 combined with 一炮多響 stays out of this release. A normal 全銃 or 半銃 一炮多響 is scored, and a single-winner 包 hand is scored. Opening 一炮多響 while 包付 is on does not clear 包付 or record an ordinary multi-win. The screen asks for 包付 to be turned off first. Inside 一炮多響, both 包 controls stay off and the screen says 一炮多響未支援包自摸或包輸.

### Undo

**Taken from the local reference:** the latest entry can be undone (還原分數), after confirmation, restoring the previous scores and the visible dealer/progress state. Undo restores a previous state; it is not an input for manually choosing a new balance. The practical correction is to undo and re-enter the correct result.

Demonstrated latest-entry undo, reversing a substitute’s self-draw of 24:

| Player | Before undo | After undo |
|---|---:|---:|
| a | 872 | 880 |
| b | −668 | −660 |
| d | −8 | 0 |
| e | 24 | 0 |

Redo is available until a new entry clears that branch. Editing an older hand is the rule in the Dealer section.

## Settlement

**Taken from the local reference:**

- Settlement (找數) is a user-requested, on-demand view of current **net** session balances, not an automatic end-of-hand, end-of-wind, or end-of-session trigger, and not a replay of each historical hand.
- It displays payment instructions as payer → recipient → amount, and must use the complete session roster, including a former player who still has a non-zero balance.
- If no player has a positive balance, the empty state is that there is no positive-balance recipient yet (未有玩家分數為正數). Opening settlement while everyone is at zero is normal.
- Settlement calculates and displays payment instructions. It does not itself mark payments as paid, move money, or expose a currency-code setting in the reference.

Demonstrated balances from before the undo above, including an unseated player:

| Player | Net balance |
|---|---:|
| a | +872 |
| b | −668 |
| c, no longer seated | −220 |
| d | −8 |
| e | +24 |

Demonstrated transfers:

| Who pays | Who receives | Payment |
|---|---|---:|
| c | e | 24 |
| c | a | 196 |
| b | a | 668 |
| d | a | 8 |

This reconciles: c pays 24 + 196 = 220; b pays 668; d pays 8; e receives 24; a receives 196 + 668 + 8 = 872. Total paid equals total received: 896. The four current table balances alone would not reconcile.

The transfer list above is what the local reference demonstrated. It is not a 麻雀諗 requirement.

**MJLum product decision:** settlement (找數) shows each non-zero net, including anyone who has left a seat with a balance, plus the Jackpot remainder. A zero is omitted. A non-zero pool is marked 尚未分配 and is not treated as another player. The user finishes payment themselves. 麻雀諗 does not compute payment instructions, does not choose a set of transfers, and does not need a transfer-choice algorithm, tie-breaking among transfer sets, or a currency label. Paid-tracking and payment execution stay out. Settlement is a screen in the room. A joined player can open it and cannot change it.

## Statistics, titles, radar, dice, and fan-help

These utilities are part of this release. The screens are in [features.md](features.md). This section records established behavior, not a UI to copy.

**Taken from the local reference:**

- Statistics are session-wide. They include everyone on the roster, including a player who has left a seat and a reserve player added before taking a seat.
- The overview counts recorded wins (食糊), self-draw wins (自摸), and occasions of dealing a winning discard (出銃). In the demonstrated totals, 自摸 is a subset of 食糊, not an extra category added on top of it.
- Individual player details also show 平均番數, 食糊率, 自摸率, 出銃率, and 平均出銃番數. In demonstrated cards, 自摸率 matched 自摸/食糊 where 食糊 > 0. Exact denominators for 食糊率 and 出銃率, the 平均番數 formula, rounding, substitution treatment, and multiple-winner aggregation were not printed on that card. The 15 November 2026 decision below is the one that applies.
- Title badges summarize performance. Demonstrated titles include 自摸王, 出銃王, 食糊王, 大牌王, 細牌王, 陪跑員, and 冧莊王 (冧 U+51A7; shown on an empty-session card together with 陪跑員). More than one player can hold the same title at once, so a title is not automatically exclusive (in the demonstrated list, c and d both had 6 出銃 and both showed 出銃王). How 冧莊王 is awarded was not shown on that card. The 15 November 2026 decision below is the one that applies.
- A radar chart is a visual summary of a player across three labelled dimensions: 進攻, 牌力, and 防守. No numeric scale, weights, or formula was established in the reference; the 麻雀諗 mapping is recorded below as a product decision.
- A dice utility (擲骰) can be used at the table to roll dice. The demonstrated dialog is − / 擲骰 / +. The count ranges from 1 to 9. A roll shows a total and a seat label (對家, 自家, and 上家 were seen; 下家 did not appear in those rolls). Demonstrated rolls: 35 對家 (9 dice), 29 自家 (9), 20 上家 (6), 13 自家 (3), 9 自家 (3), 3 對家 (1). After the dialog closed, scores were still 0 and d was still 莊 with 東圈東風: the roll did not assign the dealer or write scores. The button label is 擲骰, not 重擲.
- Fan-help is opened from the 食糊! dialog by the circled ? beside 番數. It is not a separate page. The full demonstrated help text is only: title "Under the current settings" (現時設定下); body "Only enter the hand-pattern fan here" (這裏只需輸入牌型番數) (這裏 uses 裏 U+88CF, not 這裡). A separate page titled 番數說明 was not shown, and no further help content was opened. This help text is reference-demonstrated, not a 麻雀諗 invention.

Demonstrated statistics list in one session:

| Player | 食糊 | 自摸 | 出銃 | Titles shown |
|---|---:|---:|---:|---|
| a | 4 | 1 | 0 | 細牌王, 陪跑員 |
| b | 8 | 0 | 2 | 食糊王 |
| c | 2 | 0 | 6 | 出銃王 |
| d | 7 | 3 | 6 | 自摸王, 大牌王, 出銃王 |

The same session’s detail card for d showed 7食糊, 3自摸, 6出銃, 7平均番數, 37%食糊率, 43%自摸率, 32%出銃率, and 5平均出銃番數, plus a radar chart labelled 進攻, 牌力, and 防守. In that card, 43% 自摸率 matches 3/7. 37% 食糊率 and 32% 出銃率 are consistent with 7/19 and 6/19, but the card did not itself display the denominator, and an earlier session-info view in the same session had shown 總局數 8, so the denominators stay unspecified.

A later session’s board was a −64, b 132, c 68, d −136, 南圈北風, b 莊, Jackpot 0. Detail cards:

| Player | 食糊 | 自摸 | 出銃 | 平均番數 | 食糊率 | 自摸率 | 出銃率 | 平均出銃番數 | Titles shown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| a | 1 | 0 | 1 | 5 | 4% | 0% | 4% | 3 | 陪跑員 |
| b | 2 | 0 | 0 | 3 | 9% | 0% | 0% | 0 | 陪跑員 |
| c | 3 | 1 | 0 | 3 | 13% | 33% | 0% | 0 | 食糊王, 自摸王, 大牌王 |
| d | 1 | 1 | 4 | 3 | 4% | 100% | 17% | 4 | 自摸王, 出銃王 |

In those cards, 自摸率 matched 自摸/食糊 where 食糊 > 0 (c 1/3, d 1/1). An empty-session card for d showed 0/0/0, 0 平均番數, 0% rates, 0 平均出銃番數, titles 冧莊王 and 陪跑員, and a radar labelled 進攻.

**MJLum product decision (15 November 2026).** Counts stay on the player, not the seat. H is a completed normal hand while seated, including a normal 流局, and excludes 詐糊, undo, a cancelled entry, a pure balance change, a pool payout, and a seat change. W includes 自摸. Z includes 出銃者包自摸, and that payer does not gain D. One 一炮多響 adds 1 to D and adds every winner’s scoring fan to L. F and L use the scoring fan. Rates are 自摸率 100×Z/W, 食糊率 100×W/H, 出銃率 100×D/H, 平均番數 F/W, and 平均出銃番數 L/D. A zero denominator is shown as 「—」. Display uses two-decimal half-up from the raw counts: floor(100x+0.5)/100, with the count fraction beside a percent, for example 33.33%（1/3）. 平均出銃番數 is labelled 多響番數合計.

Titles remain not automatically exclusive.

- **食糊王:** every player whose 食糊 count equals the highest 食糊 count, provided that highest count is at least 1. If every 食糊 count is 0, no one receives 食糊王.
- **自摸王:** every player whose 自摸 count equals the highest 自摸 count, provided that highest count is at least 1. If every 自摸 count is 0, no one receives 自摸王.
- **出銃王:** every player whose 出銃 count equals the highest 出銃 count, provided that highest count is at least 1. If every 出銃 count is 0, no one receives 出銃王. Ties share the title, as in the demonstrated list where c and d both had 6 出銃 and both showed 出銃王.
- **大牌王:** highest unrounded F/W among players with at least 3 食糊.
- **細牌王:** lowest unrounded F/W among those same players. If fewer than two players are eligible, or every eligible average is equal, neither title is awarded.
- **冧莊王:** longest automatic 留莊 of at least 3. The count starts at 0. A dealer win, including 一炮多響 that includes the dealer, or a 流局 while 流局時過莊 is off, adds 1. 過莊 returns it to 0. A manual dealer change does not add to the record. A non-dealer 詐糊 that leaves the dealer in place adds 1 and does not add W.
- **陪跑員:** every player who holds none of 食糊王, 自摸王, 出銃王, or 大牌王. Holding 細牌王 or 冧莊王 does not prevent 陪跑員. If every player holds at least one of those four titles, no one receives 陪跑員.

The demonstrated title list is consistent with this rule. Other players’ 平均番數 were not shown, so that screen does not independently prove the 大牌王 / 細牌王 averages.

**MJLum product decision (15 November 2026).** Each radar axis is 0–100 with no extra weights. 進攻 = 100×W/H. 防守 = 100×(1−D/H). 牌力 = 100×clamp((F/W−起糊)/(滿糊−起糊), 0, 1). H = 0 shows 未有資料 for 進攻 and 防守. W = 0 or 起糊 = 滿糊 shows 未有資料 for 牌力. A missing axis is not drawn as 0.

**MJLum product decision:** the dice utility is only a roll so players can see where they start collecting tiles from the four walls (bridges) in real life. Minimum 1 die, maximum 9 dice. It does not assign the dealer or write scores. This purpose sentence is not on-screen copy from the reference; the demonstrated UI is recorded above.

**MJLum product decision (3 December 2026).** Fan-help stays the short popup already recorded above: title 現時設定下; body 這裏只需輸入牌型番數 (這裏 uses 裏 U+88CF, not 這裡). No further fan-help content is required for this release. There is no extra help article and no new fan-help flow. The user still types the 牌型番數. This help text remains reference-demonstrated, not a 麻雀諗 invention.

**MJLum product decision (3 December 2026).** The substitution money-attribution control is recorded in the Seats, roster, and substitution section.

## Sharing

The room code and the room link join a logged-in account as a player. They do not make that account a GM. The share link is `https://<site-origin>/join/<token>`. `<token>` is a long random share token for that room, not the 6-character room code (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`), which remains the typed entry on the room list. Opening a share link requires login, then the name entry when this is the first login, then that room. The code alone does not open the room. The code is not sent by email. A closed or replaced link or code is disabled and no longer lets a new account join. An account that has already joined still opens the room from its list and keeps the role it already has. Rejoining after leaving does not restore a prior GM role. Do not add a separate result-card, profile, or settlement export.

## Settings

Settings follow the local reference. This is a behavior and options inventory, not a UI to copy. Defaults are recorded only when the reference states them, a documented flow shows a remaining selected value, or a product decision records them. UI language is Traditional Chinese — Hong Kong only; a language-switch setting is not implied. The app is ad-free, and that is not an optional setting.

### Rule setup

| Setting | Meaning | Default, if stated |
|---|---|---|
| 玩法名稱 | Name of this rules setup | Demonstrated default: 新玩法 |
| 人數 | Game format: 四人麻雀 or 三人麻雀 | In the demonstrated custom-setup flow, four-player remained selected. Not independently labelled as a global product default. |
| 全銃 / 半銃 | How a discard-win loss is allocated. 全銃 is the winner receiving the ordinary amount from the discarder only. Four-player and three-player 半銃 splits are in the Player count section. 包付 on a 半銃 table replaces that split for the hand. | In one demonstrated custom-setup flow, 全銃 remained selected. A later edited 五一辣辣上 configuration was used with 半銃. Not independently labelled as a global default. |
| 番數設定 (min / max) | Minimum winning fan (起糊) and capped fan (滿糊) | Not generally stated. 起糊 can go to 0. 滿糊 was moved from 8 through 10 to 13, where the control sat at its right-hand end in the reference. For 麻雀諗, 滿糊 may be set above 13 (product decision); do not invent undemonstrated rows. |
| 食糊分數 (per fan) | Editable ordinary-win amount for each fan level in range | No universal default. Depends on the chosen preset or custom edits. The demonstrated custom 3–10 table is recorded in the Fan range section; opened 辣辣上 and 半辣上 tables are recorded in the Rules, presets section. Editing one cell does not automatically recalculate later fans. |
| 自摸分數 / 自摸倍數 | Displayed self-draw total, derived from the ordinary amount × the current multiplier | Demonstrated default ×1.50. The multiplier is editable (×2.00 was used in play). |
| Jackpot 啟用 | Optional shared pool associated with drawn hands. Included as a visible option. 流局 contributions, 贏取Jackpot, and 平分Jackpot are recorded in the Jackpot section. | Off in the opened 五一辣辣上 rule setup. |
| 流局時每位玩家須付彩池 | When Jackpot is on: numeric contribution each player owes the pool on a drawn hand | The field is hidden when Jackpot is off. When first revealed, the value started at 0 and is editable. A typed 010 was used as 10. Applying the contribution in play is recorded in the Jackpot section. |
| 紀錄莊家及圈風 | Enable dealer and circle/wind progress tracking (does not change score-table amounts) | On in the opened 五一辣辣上 rule setup, and enabled in the played reference sessions. Not independently labelled as a global product default. |
| 流局時過莊 | When dealer/wind tracking is on: whether the dealer passes on a drawn hand | On in some demonstrated setups; off in another. Both states are recorded in the Dealer section. |

After configuration, the setup is confirmed. An edited-preset path may offer to cancel, use the configuration once without saving, or save it as a custom rules entry.

### In-session controls

| Control | Meaning | Default / inspected state, if stated |
|---|---|---|
| Who is dealer | Select the current dealer | No default stated (chosen by the user) |
| 重置連莊數 | Reset consecutive-dealer count when manually setting the dealer | Shown on in the inspected reference dialog; downstream count behavior was not independently tested |
| 重新開始計算圈風 | Restart circle/wind counting when manually setting the dealer | Off leaves 圈風. On sets 東圈東風 immediately and can be undone. The change does not add a 留莊 record. |
| 改下一手玩法 | Inspect the rules in session and stage a change for later hands | Follows Version 1, as recorded in the Dealer section. Only a GM can make that edit in a game room. |
| Progress display: 圈風 / 局數 | Display choice for session progress (not a score change) | Default 圈風. With 紀錄莊家及圈風 on, 圈風 shows a large 東圈東風-style label, four wind tabs, and the 莊家 line. Otherwise a large `已完成 <handCount> 手` and the same 莊家 line. No other main-table layout. |
| History emphasis: 事件 / 分數 / 綜合 | What the ledger emphasizes | Default 事件. Screen state only, not a saved preference. |
| History order: 順序 / 倒序 | Ledger order, forward (順序) or reverse (倒序) | Default 順序. Screen state only, not a saved preference. |

**MJLum product decision (3 December 2026).** Progress display, history order, and history emphasis follow Version 1. The progress default is 圈風. With 紀錄莊家及圈風 on, 圈風 shows a large 東圈東風-style label, four wind tabs, and the 莊家 line. Otherwise the large line is `已完成 <handCount> 手`, with the same 莊家 line. There is no other main-table layout. History order defaults to 順序, and history emphasis defaults to 事件. Both remain in-session display controls (screen state only), not a saved preference. There is no further scorekeeper preference layer beyond the recorded rule setup and those in-session controls. Version 2 account and room settings stay account and room administration. They are not a new scorekeeper preference layer.

## Unanswered questions

These scoring decisions were specified and recorded above. The release still includes the corresponding options. A missing formula stays blocked; it is not filled in by assumption.

Resolved, 14 November 2026, and recorded in the sections above (kept here only as a pointer):

- Four-player 半銃 rounding when F is not divisible by 4 uses decimals and does not integer-round.
- 詐糊 with 詐糊賠位自摸 on, including a confirmed settlement and a dealer 過莊.
- 出銃者包自摸 and 出銃者包輸 confirmed four-player settlements.
- Jackpot 流局 contribution, 贏取Jackpot, and 平分Jackpot (all-four split).
- 起糊 can go to 0; 自摸倍數 is editable; decimal display to two places was shown.
- 流局時過莊 off: 莊 and 圈風 stay put, and 冧X increments.
- Opened 半辣上 tables (3番4, 二五雞, 五一, 一二蚊 including 0起/13滿) and further 3番4辣辣上 rows.
- Demonstrated three-player 3番4辣辣上 全銃 ×1.33 rows and hands.
- Dice UI and 1–9 limits; 番數? full text; statistics fields including 平均番數 and rates.
- Statistic formulas, denominators, two-decimal half-up display, 一炮多響 aggregation, and 冧莊王 (15 November 2026).
- 新牌局 reuse switches prefill the next session and do not block it. Both on keeps people, seats, and rules. Players only returns to 玩法設定 with those people. Rules only opens empty seats with the same rules. Both off opens 玩法設定 with empty seats. Scores, statistics, history, 連莊, and 圈風 reset. A non-zero Jackpot pool must be allocated or the old session kept; it is not carried silently. On 3 December 2026 that carry was confirmed: the pool moves into the next game only with an explicit 轉入新局. A change of seat count asks who sits, and anyone not chosen stays a reserve (15 November 2026).
- Settlement transfer-choice is not needed (麻雀諗 product decision).

Still open for this release, and recorded in [releases/v2.0.0.md](releases/v2.0.0.md) rather than given a formula here:

- Scoring combinations the guide does not record a formula for. Those stay blocked. Research on 3 December 2026 found no clear official Hong Kong mahjong formula for them, and no formula is invented: 一炮多響 together with 包自摸 or 包輸 (the screen says 一炮多響未支援包自摸或包輸; the 16 November 2026 decision stands); and 例牌 together with 詐糊 or 一炮多響 (the screen says 例牌未支援詐糊或一炮多響; 例牌 remains a normal win at the current 滿糊 amount, and that combination is refused).

Fan-help beyond the short popup, in-entry override of the calculated total, and unopened fan rows when 滿糊 is set past the demonstrated table are decided in the sections above and are no longer in this list.

New decided rules should be added to the sections above and removed from this list.
