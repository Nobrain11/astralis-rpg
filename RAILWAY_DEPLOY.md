# Deploying Astralis to Railway

## Prerequisites
- Railway account at railway.app
- PostgreSQL database (Railway provides one)
- Your Telegram bot token

## Step 1 — Connect your repo
1. Push this repo to GitHub
2. In Railway → New Project → Deploy from GitHub repo
3. Select this repository

## Step 2 — Add a PostgreSQL database
1. In Railway → New → Database → PostgreSQL
2. Copy the `DATABASE_URL` from the PostgreSQL service's Variables tab

## Step 3 — Set environment variables
In Railway → your service → Variables, add:

| Variable | Value |
|---|---|
| `DATABASE_URL` | From your Railway PostgreSQL service |
| `TELEGRAM_BOT_TOKEN` | `8887125436:AAHUNyczGtjHsFk8Hbl_JJ2b4iU4v7vdIb8` |
| `WEBHOOK_URL` | Your Railway app URL e.g. `https://astralis.up.railway.app` |
| `BOT_USERNAME` | Your bot's username from BotFather (without @) |
| `SOLANA_RPC_URL` | Your Solana RPC endpoint (e.g. from Helius, Alchemy, or QuickNode) |
| `MAGIC_MINT_ADDRESS` | The $MAGIC token mint address on Solana |
| `MINI_APP_URL` | Your Telegram Mini App URL (after setting up via BotFather) |
| `PUBLIC_BASE_URL` | Your Railway public URL e.g. `https://astralis.up.railway.app` (enables class art photos in bot) |
| `PORT` | `3000` |
| `NODE_ENV` | `production` |

## Step 4 — Run DB migrations
After first deploy, open Railway shell and run:
```bash
pnpm --filter @workspace/db run push
```

Or add it as a Railway deploy command.

## Step 5 — Set Telegram Webhook
Once deployed, the server automatically sets the webhook to:
`${WEBHOOK_URL}/api/bot/webhook`

You can verify it's set by visiting:
`https://api.telegram.org/bot<TOKEN>/getWebhookInfo`

## Step 6 — Set up Telegram Mini App (optional)
1. Message @BotFather → `/newapp`
2. Set the URL to `https://your-railway-domain.up.railway.app/mini-app`
3. Set `MINI_APP_URL` to `https://t.me/YourBotName/app`

## Railway Build Config
The `railway.json` and `Dockerfile` in the root handle the build automatically.

## Health Check
Railway pings `/api/healthz` to confirm the service is alive.

## Troubleshooting
- **Bot not responding**: Check `TELEGRAM_BOT_TOKEN` and `WEBHOOK_URL`
- **DB errors**: Make sure `DATABASE_URL` is set and migrations ran
- **Solana verify failing**: Check `SOLANA_RPC_URL` and `MAGIC_MINT_ADDRESS`
