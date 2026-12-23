# AGENTS.md

## Cursor Cloud specific instructions

### Product overview

Deck of Mandate is a fully client-side, single-player, turn-based strategy card game (React + TypeScript + Vite). There is no backend, database, or external API — all state lives in-memory and optionally in browser LocalStorage.

Playable **levels** load via `src/levels/registerAll.ts`, which discovers `src/levels/<campaignId>/registerCampaign.ts` (one file per campaign folder). Each campaign’s `registerCampaign.ts` merges chapter modules from that folder (e.g. `sunking/chapters/*.ts`). **Template-related TypeScript types** (`CardTemplateId`, events, effects, tags, statuses) live in `src/levels/types/`. Sun King **card/event/status template data** lives under `src/levels/sunking/templates/` (re-exported from `src/data/`). Campaign i18n is merged from `src/levels/sunking/` (e.g. `sunkingLocales.ts`, `locales/*`). Vitest preloads the same registration through `src/test/setupLevels.ts`.

**Campaign selection** goes through `src/levels/campaignEntries.ts`, which discovers `src/levels/<campaignId>/campaignEntry.tsx` (exporting `campaignEntry: CampaignEntry`). `src/app/CampaignShell.tsx` renders the active campaign's `Root`; `src/components/CampaignSwitcher.tsx` is the start-menu picker. Sun King's entry renders `src/app/Game.tsx`. The **甄嬛传 (`zhenhuan`) campaign** is fully self-contained under `src/levels/zhenhuan/` (own data, rules engine, persistence, UI; Chinese only; helpers shared by the three stage engines are in `logic/engineCommon.ts`; `data/stage2Content.ts` / `data/stage3Content.ts` re-export the per-section tables in `data/stage2/` / `data/stage3/`; autosaves are replayed whatever build wrote them, and the build id stored with them (`logic/saveVersion.ts`) is only checked when a replay fails) and does not use the `registerCampaign.ts` / `load/content.ts` pipelines; its specs are `src/levels/zhenhuan/docs/design.md` (第一关) and `design-stage2.md` (第二关; engine `logic/stage2Engine.ts`, sessions / run codes `logic/session.ts`) and `design-stage3.md` (第三关「青灯凤阙」; engine `logic/stage3Engine.ts` (entry points; the modules live in `logic/stage3/`), UI `ui/Stage3Game.tsx` (sub-components in `ui/stage3/`), run codes `ZH3-`; implementation choices still to confirm are listed in `stage3-implementation-notes.md`); art specs (card / event / backdrop ratios, sizes, naming) are in `docs/art-spec.md` and the ChatGPT image prompts in `docs/art-prompts.md`.

Several files under `src/logic/` are **campaign façades**: they only re-export APIs from `src/levels/campaignLogicBundle.ts` (which merges the active campaign pack, today Sun King). Examples include `eventTags.ts`, `opponentHabsburg.ts`, `cardCost.ts`, `turnFlow.ts`, and `antiFrenchSentiment.ts`. Content-level and wire-level tests for those features generally live next to the campaign under `src/levels/sunking/logic/*.test.ts`; `src/logic/*.test.ts` keeps thin smoke tests where a stable framework import path is still useful.

### UI guidelines

Any UI change must follow the progressive-disclosure rules in `docs/ui-guidelines.md` (concise by default, details collapsible, no hiding of decision-critical info).

### Running the app

Standard npm scripts are defined in `package.json`:

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite dev server (hot-reload) on port 5173 |
| `npm test` | Run Vitest unit tests |
| `npm run build` | Type-check (`tsc --noEmit`) then production bundle |
| `npm run preview` | Preview the production build locally |

### Non-obvious caveats

- **Peer dependency conflict**: `npm install` may fail with an `ERESOLVE` error due to `@vitejs/plugin-react` peer dependency on vite. Use `npm install --legacy-peer-deps` to work around this.
- **Deprecation warnings**: Vite 8 emits warnings about `esbuild` option and `optimizeDeps.rollupOptions` being deprecated. These are cosmetic and do not affect functionality.
- **No lint script**: There is no dedicated ESLint configuration or `npm run lint` script. Type-checking is done via `tsc --noEmit` (included in the `build` script).
- **Node.js version**: CI uses Node 22. The VM already has Node 22 available.
- **Dev server host binding**: To access from outside the container, use `npm run dev -- --host 0.0.0.0`.
