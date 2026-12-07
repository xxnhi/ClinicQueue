# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

A clinic waiting-queue app (MVP, business rules BR-01..BR-05 in `README.md`): one queue, one doctor, called strictly in ticket order, estimated wait **T = N × 5 min**. Patients open `/so/<number>` (from a QR code) or type their number on `/`; reception works on `/le-tan`. UI text is Vietnamese-first with English; code comments are in Vietnamese.

Only ticket numbers and statuses are stored — never patient names or medical data. Keep it that way.

## Commands

pnpm only (pinned in `packageManager`), Node 26.

```
pnpm db:up                 # PostgreSQL in Docker (docker-compose.yml)
pnpm db:migrate --name x   # create/apply a migration (prisma migrate dev)
pnpm prisma db seed        # sample data (prisma/seed.ts)
pnpm dev                   # http://localhost:3000
pnpm test                  # vitest run (src/**/*.test.ts)
pnpm vitest run src/domain/queue.test.ts -t "pickNext"   # one file / one test
pnpm typecheck             # tsc --noEmit
pnpm lint                  # oxlint --type-aware (needs oxlint-tsgolint installed, currently missing)
pnpm build
```

`DATABASE_URL` must be set (see `.env.example`); `CLINIC_TZ` defaults to `Asia/Ho_Chi_Minh`. The Prisma client is generated into `src/generated/prisma` on `postinstall` — import from `@/generated/prisma/client`, run `pnpm db:generate` after schema changes. Prisma config is in `prisma.config.ts`.

## Architecture

Three layers, kept strictly apart:

- **`src/domain/queue.ts`** — pure business rules, no DB: statuses and `TRANSITIONS`, `ACTIVE` (what counts toward N), `countAhead`, `pickNext`, `canSkip`, `patientView`, `serviceDateOf`. All rule logic belongs here and is unit-tested in `queue.test.ts` (the only tests).
- **`src/server/`** (`server-only`) — `queue-service.ts` does all DB reads/writes. Every write goes through `withQueueLock`: a Prisma transaction that takes `pg_advisory_xact_lock` keyed by the service day, re-checks state inside the transaction, returns `{ ok: false, error: "INVALID_STATE" | ... }` instead of throwing, and on success calls `notifyQueueChanged()`. New write actions must follow the same pattern and also write a `TicketEvent` row (the change history).
- **`src/app/api/*`** — thin route handlers. `/api/staff/actions` is one POST endpoint with a Zod discriminated union on `action`; failures return 409 with the `ActionError` code, which the UI maps to text in `t.staff.errors`.

Key behaviours spread across files:

- **Service day:** tickets are partitioned by `serviceDate` (`YYYY-MM-DD` in `CLINIC_TZ`, from `server/clock.ts`); numbers restart daily. `(serviceDate, number)` is unique.
- **Live updates:** `server/events.ts` is an in-process `EventEmitter` on `globalThis`; `/api/events` streams SSE `changed` events. Clients use `useLiveJson` (`src/lib/live.ts`), which refetches the JSON endpoint on each event, plus a 30 s polling fallback. Single Node process only.
- **Timers use server time:** calling a ticket stores `calledAt`/`deadlineAt`; clients count down from `deadlineAt` via `useServerNow`, which corrects for the client clock offset using `serverNow` from each response. Skipping is refused before the deadline (`TOO_EARLY`) and never happens automatically.
- **Re-issue (BR-05):** a skipped ticket gets a new number at the end of the queue, linked via `reissuedFromId`; the old ticket stays `SKIPPED`.

Not implemented yet: staff authentication (`/le-tan` and `/api/staff/*` are open), printing tickets with QR codes, handling tickets still waiting at closing time.

## Frontend conventions

- Client screens are `src/components/PatientScreen.tsx` and `StaffScreen.tsx`; the shared `Header` holds the language and theme toggles.
- **i18n:** `src/lib/i18n.tsx` — `en` is typed as `Dict = typeof vi`, so every new string must be added to both. Use `useLang().t`.
- **Styling:** hand-written CSS in `src/app/globals.css` (Tailwind is imported but class names are custom). All colours are CSS variables; `[data-theme="light"]` overrides the dark defaults in `:root`. Use the variables (status colours too: `var(--cyan|--soon|--now|--ok|--mute)`), never hardcoded hex. The hologram `.card` deliberately stays dark in both themes and re-declares the dark tokens locally.
- **Theme:** `src/lib/theme.tsx` injects a boot script with `useServerInsertedHTML` to set `data-theme` before paint (saved `pk-theme` in localStorage, else the OS preference), following Next's "preventing flash before hydration" guide.
