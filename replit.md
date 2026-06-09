# Astralis RPG

A full-featured Telegram RPG bot + Mini App built on $MAGIC (Solana). Players create heroes, run missions, fight PvP, join guilds, upgrade items, and earn/burn $MAGIC tokens.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server + Telegram bot (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Bot: node-telegram-bot-api (polling in dev, webhook in production)
- Blockchain: @solana/web3.js + @solana/spl-token for $MAGIC verification
- Build: esbuild (ESM bundle)
- Deploy: Railway (Dockerfile + railway.json at repo root)

## Where things live

- `artifacts/api-server/src/bot/` — all Telegram bot command handlers
- `artifacts/api-server/src/bot/commands/` — one file per feature domain
- `artifacts/api-server/src/lib/game-constants.ts` — all game config (costs, classes, missions)
- `artifacts/api-server/src/lib/solana.ts` — Solana tx verification
- `artifacts/api-server/src/routes/game-api.ts` — REST endpoints for Mini App
- `lib/db/src/schema/` — DB tables: heroes, missions, items, guilds, pvp, deposits, quests, referrals
- `RAILWAY_DEPLOY.md` — step-by-step Railway deployment guide

## Architecture decisions

- Bot runs in polling mode locally, switches to webhook when `WEBHOOK_URL` env var is set (Railway)
- All $MAGIC costs burn tokens on-chain; deposit verified by parsing Solana tx via RPC
- Hero creation uses a two-step flow: class selection (inline keyboard) → name (text message)
- Game constants are centralized in `game-constants.ts` — change prices/rewards there only
- Mini App served as static files from `/mini-app` path on same Express server

## Product

- `/create` — Choose from 7 hero classes, set your hero name
- `/mission` — 5 difficulty tiers (1h–24h), burn $MAGIC, earn XP + loot
- `/pvp` — Fight random players, win $MAGIC, injure opponents
- `/heal` — Restore HP for 50,000 $MAGIC
- `/guild` + `/createguild` + `/raid` — Guild system with raid boss
- `/upgrade` — 6 rarity tiers, +50% stats per upgrade
- `/quests` — Daily quests with $MAGIC rewards
- `/deposit` + `/verify` — Solana $MAGIC on-chain deposit verification
- `/leaderboard` — Top 15 by power score

## User preferences

_Populate as you build._

## Gotchas

- Dev uses polling; production (Railway) uses webhook via `WEBHOOK_URL` env var
- The `MAGIC_MINT_ADDRESS` and `SOLANA_RPC_URL` must be set for deposit verification to work
- DB schema push required after first deploy: `pnpm --filter @workspace/db run push`
- See `RAILWAY_DEPLOY.md` for full deployment instructions

## Pointers

- See `pnpm-workspace` skill for workspace structure
- See `RAILWAY_DEPLOY.md` for Railway deployment
