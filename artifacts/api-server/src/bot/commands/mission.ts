import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable, activeMissionsTable, itemsTable, questProgressTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getHero, getOrCreateQuestProgress, formatMagic } from "../../lib/bot-helpers";
import { MISSIONS, ITEM_POOL, QUEST_REWARDS } from "../../lib/game-constants";
import { levelUpIfNeeded } from "../../lib/bot-helpers";

export async function handleMission(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }
  if (hero.isInjured) { await bot.sendMessage(chatId, "🩹 You're injured! Use /heal first (costs 50,000 $MAGIC)."); return; }

  const [active] = await db.select().from(activeMissionsTable)
    .where(and(eq(activeMissionsTable.telegramId, userId), eq(activeMissionsTable.isCollected, 0)));
  if (active) {
    const now = new Date();
    const done = new Date(active.completesAt);
    if (now < done) {
      const remaining = Math.ceil((done.getTime() - now.getTime()) / 60000);
      const hrs = Math.floor(remaining / 60);
      const mins = remaining % 60;
      await bot.sendMessage(chatId,
        `⏳ *Mission in progress!*\n\n${active.difficultyEmoji} ${active.difficulty}\n` +
        `⏳ Time remaining: ${hrs}h ${mins}m\n\nUse /collect when done.`,
        { parse_mode: "Markdown" }
      );
      return;
    }
    await bot.sendMessage(chatId, "✅ Your mission is complete! Use /collect to claim your rewards.");
    return;
  }

  const keyboard: TelegramBot.InlineKeyboardMarkup = {
    inline_keyboard: MISSIONS.map(m => ([{
      text: `${m.emoji} ${m.difficulty} — ${m.durationHours}h | XP: ${m.xpMin}-${m.xpMax} | Cost: ${formatMagic(m.magicCost)} $MAGIC`,
      callback_data: `start_mission_${m.difficulty}`,
    }])),
  };

  await bot.sendMessage(chatId,
    `🗺️ *Choose Your Mission*\n\nEach mission burns 100,000 $MAGIC.\nHigher difficulty = more XP and better loot!`,
    { parse_mode: "Markdown", reply_markup: keyboard }
  );
}

export async function handleStartMission(bot: TelegramBot, query: TelegramBot.CallbackQuery, difficulty: string) {
  const chatId = query.message?.chat.id;
  const userId = String(query.from.id);
  if (!chatId) return;
  await bot.answerCallbackQuery(query.id);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const mission = MISSIONS.find(m => m.difficulty === difficulty);
  if (!mission) { await bot.sendMessage(chatId, "❌ Invalid mission."); return; }

  if (hero.magicBalance < mission.magicCost) {
    await bot.sendMessage(chatId, `❌ Not enough $MAGIC! You need ${formatMagic(mission.magicCost)} but have ${formatMagic(hero.magicBalance)}.`);
    return;
  }

  const [existing] = await db.select().from(activeMissionsTable)
    .where(and(eq(activeMissionsTable.telegramId, userId), eq(activeMissionsTable.isCollected, 0)));
  if (existing) { await bot.sendMessage(chatId, "⏳ You're already on a mission!"); return; }

  const completesAt = new Date(Date.now() + mission.durationHours * 3600 * 1000);
  await db.insert(activeMissionsTable).values({
    heroId: hero.id,
    telegramId: userId,
    difficulty: mission.difficulty,
    difficultyEmoji: mission.emoji,
    xpMin: mission.xpMin,
    xpMax: mission.xpMax,
    magicBurned: mission.magicCost,
    durationHours: mission.durationHours,
    completesAt,
  });

  await db.update(heroesTable).set({
    magicBalance: hero.magicBalance - mission.magicCost,
    magicBurned: hero.magicBurned + mission.magicCost,
  }).where(eq(heroesTable.telegramId, userId));

  await bot.sendMessage(chatId,
    `🌌 *Mission Started!*\n\n${mission.emoji} ${mission.difficulty}\n` +
    `⏳ Duration: ${mission.durationHours}h 0m\n` +
    `✨ XP: ${mission.xpMin}–${mission.xpMax}\n` +
    `🔥 Burned: ${formatMagic(mission.magicCost)} $MAGIC\n\nUse /collect when done.`,
    { parse_mode: "Markdown" }
  );
}

export async function handleCollect(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const [active] = await db.select().from(activeMissionsTable)
    .where(and(eq(activeMissionsTable.telegramId, userId), eq(activeMissionsTable.isCollected, 0)));
  if (!active) { await bot.sendMessage(chatId, "❌ No active mission. Use /mission to start one."); return; }

  const now = new Date();
  const done = new Date(active.completesAt);
  if (now < done) {
    const remaining = Math.ceil((done.getTime() - now.getTime()) / 60000);
    const hrs = Math.floor(remaining / 60);
    const mins = remaining % 60;
    await bot.sendMessage(chatId, `⏳ Mission not done yet! ${hrs}h ${mins}m remaining.`);
    return;
  }

  const xpGained = active.xpMin + Math.floor(Math.random() * (active.xpMax - active.xpMin + 1));
  const lootChance = Math.random();
  let lootMsg = "";

  if (lootChance < 0.4) {
    const itemTemplate = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)]!;
    const statValue = itemTemplate.base + Math.floor(Math.random() * 3);
    await db.insert(itemsTable).values({
      heroId: hero.id,
      telegramId: userId,
      name: itemTemplate.name,
      type: itemTemplate.type,
      rarity: "Common",
      statKey: itemTemplate.statKey,
      statValue,
      level: 1,
    });
    lootMsg = `\n📦 Loot: *${itemTemplate.name}* (+${statValue} ${itemTemplate.statKey})`;
  }

  await db.update(activeMissionsTable).set({ isCollected: 1 }).where(eq(activeMissionsTable.id, active.id));
  await db.update(heroesTable).set({ xp: hero.xp + xpGained, missionsCompleted: hero.missionsCompleted + 1 })
    .where(eq(heroesTable.telegramId, userId));

  let updatedHero = (await db.select().from(heroesTable).where(eq(heroesTable.telegramId, userId)))[0]!;
  updatedHero = await levelUpIfNeeded(updatedHero);

  // Quest progress
  const quest = await getOrCreateQuestProgress(userId);
  if (!quest.missionCompleted) {
    await db.update(questProgressTable).set({
      missionCompleted: true,
      magicEarned: quest.magicEarned + QUEST_REWARDS.missionCompleted,
    }).where(eq(questProgressTable.id, quest.id));
    await db.update(heroesTable).set({ magicBalance: updatedHero.magicBalance + QUEST_REWARDS.missionCompleted })
      .where(eq(heroesTable.telegramId, userId));
  }

  const levelUpMsg = updatedHero.level > hero.level ? `\n\n🎉 *LEVEL UP! You're now Level ${updatedHero.level}!*` : "";

  await bot.sendMessage(chatId,
    `✅ *Mission Complete!*\n\n${active.difficultyEmoji} ${active.difficulty}\n` +
    `✨ XP Gained: +${xpGained}${lootMsg}${levelUpMsg}\n\n` +
    `Use /mission for another adventure!`,
    { parse_mode: "Markdown" }
  );
}
