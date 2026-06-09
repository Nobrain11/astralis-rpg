---
name: Astralis Solana config
description: Solana RPC, mint address, and treasury wallet for $MAGIC token integration
---

**RPC:** Stored as secret `SOLANA_RPC_URL` (Helius endpoint with API key — never hardcode)

**Mint:** `Htg5dsESFUSRdtNQ42JCgkUx5ikH6sK54nfkWFVdpump` — stored as env var `MAGIC_MINT_ADDRESS`

**Treasury wallet:** `JBUhpbUiv5n5xbYE6hYb3DriTC5Mta3H1jA3ozyaSiaX` — hardcoded in game-constants.ts (public address, safe to commit)

**Why:** Helius URL contains an API key so it must be a Replit secret. Mint address is a public blockchain address so env var is fine.

**How to apply:** Both are read in `game-constants.ts` via `process.env`. The Solana verification logic is in `artifacts/api-server/src/lib/solana.ts`.
