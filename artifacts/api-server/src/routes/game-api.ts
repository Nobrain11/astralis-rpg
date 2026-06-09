import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { heroesTable, itemsTable, guildsTable, activeMissionsTable, pvpLogsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Mini App endpoints — used by the Telegram Web App frontend

router.get("/game/hero/:telegramId", async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params["telegramId"]) ? req.params["telegramId"][0] : req.params["telegramId"];
  if (!raw) { res.status(400).json({ error: "Missing telegramId" }); return; }

  const [hero] = await db.select().from(heroesTable).where(eq(heroesTable.telegramId, raw));
  if (!hero) { res.status(404).json({ error: "Hero not found" }); return; }
  res.json(hero);
});

router.get("/game/heroes/leaderboard", async (_req: Request, res: Response): Promise<void> => {
  const heroes = await db.select().from(heroesTable)
    .orderBy(desc(heroesTable.powerScore))
    .limit(15);
  res.json(heroes);
});

router.get("/game/hero/:telegramId/inventory", async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params["telegramId"]) ? req.params["telegramId"][0] : req.params["telegramId"];
  if (!raw) { res.status(400).json({ error: "Missing telegramId" }); return; }

  const items = await db.select().from(itemsTable).where(eq(itemsTable.telegramId, raw));
  res.json(items);
});

router.get("/game/hero/:telegramId/mission", async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params["telegramId"]) ? req.params["telegramId"][0] : req.params["telegramId"];
  if (!raw) { res.status(400).json({ error: "Missing telegramId" }); return; }

  const [mission] = await db.select().from(activeMissionsTable)
    .where(eq(activeMissionsTable.telegramId, raw))
    .orderBy(desc(activeMissionsTable.createdAt))
    .limit(1);
  res.json(mission ?? null);
});

router.get("/game/guilds", async (_req: Request, res: Response): Promise<void> => {
  const guilds = await db.select().from(guildsTable)
    .orderBy(desc(guildsTable.totalPower))
    .limit(20);
  res.json(guilds);
});

router.get("/game/hero/:telegramId/pvp-history", async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params["telegramId"]) ? req.params["telegramId"][0] : req.params["telegramId"];
  if (!raw) { res.status(400).json({ error: "Missing telegramId" }); return; }

  const logs = await db.select().from(pvpLogsTable)
    .where(eq(pvpLogsTable.attackerId, raw))
    .orderBy(desc(pvpLogsTable.createdAt))
    .limit(10);
  res.json(logs);
});

export default router;
