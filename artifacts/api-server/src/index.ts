import app from "./app";
import { logger } from "./lib/logger";
import { createBot } from "./bot";
import { startDepositPoller } from "./lib/deposit-poller";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const token = process.env["TELEGRAM_BOT_TOKEN"];
if (!token) {
  logger.warn("TELEGRAM_BOT_TOKEN not set — bot will not start");
} else {
  const webhookUrl = process.env["WEBHOOK_URL"];
  if (webhookUrl) {
    // Webhook mode for Railway production
    const bot = createBot(token, webhookUrl);
    bot.setWebHook(`${webhookUrl}/api/bot/webhook`).then(() => {
      logger.info({ webhookUrl }, "Telegram webhook set");
    }).catch(err => logger.error({ err }, "Failed to set webhook"));
    startDepositPoller(bot);
  } else {
    // Polling mode for development
    const bot = createBot(token);
    logger.info("Telegram bot started in polling mode");
    startDepositPoller(bot);
  }
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }
  logger.info({ port }, "Astralis server listening");
});
