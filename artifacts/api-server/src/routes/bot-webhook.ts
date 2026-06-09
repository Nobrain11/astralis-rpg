import { Router, type IRouter, type Request, type Response } from "express";
import TelegramBot from "node-telegram-bot-api";
import { getBot } from "../bot";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/bot/webhook", async (req: Request, res: Response): Promise<void> => {
  const bot = getBot();
  if (!bot) {
    res.status(503).json({ error: "Bot not initialized" });
    return;
  }
  try {
    bot.processUpdate(req.body as TelegramBot.Update);
    res.sendStatus(200);
  } catch (err) {
    logger.error({ err }, "Error processing webhook update");
    res.sendStatus(200); // always 200 to Telegram
  }
});

export default router;
