import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable, pvpLogsTable, questProgressTable } from "@workspace/db";
import { eq, ne, sql } from "drizzle-orm";
import { getHero, getOrCreateQuestProgress, formatMagic } from "../../lib/bot-helpers";
import { PVP_REWARD, QUEST_REWARDS } from "../../lib/game-constants";

export async function handlePvp(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }
  if (hero.isInjured) { await bot.sendMessage(chatId, "🩹 You're injured! Heal first with /heal."); return; }

  const pvpCost = 50_000;
  if (hero.magicBalance < pvpCost) {
    await bot.sendMessage(chatId, `❌ You need ${formatMagic(pvpCost)} $MAGIC to enter PvP. Current balance: ${formatMagic(hero.magicBalance)}`);
    return;
  }

  // Pick a random opponent (not self, not injured)
  const opponents = await db.select().from(heroesTable)
    .where(ne(heroesTable.telegramId, userId))
    .limit(20);

  const available = opponents.filter(o => !o.isInjured);
  if (available.length === 0) {
    await bot.sendMessage(chatId, "❌ No opponents available right now. Try again later!");
    return;
  }

  const opponent = available[Math.floor(Math.random() * available.length)]!;

  // Battle simulation
  const heroScore = hero.powerScore + Math.floor(Math.random() * 30);
  const oppScore = opponent.powerScore + Math.floor(Math.random() * 30);
  const heroWins = heroScore > oppScore;

  // Deduct PvP entry cost
  await db.update(heroesTable).set({
    magicBalance: hero.magicBalance - pvpCost,
    magicBurned: hero.magicBurned + pvpCost,
  }).where(eq(heroesTable.telegramId, userId));

  if (heroWins) {
    // Hero wins
    await db.update(heroesTable).set({
      pvpWins: hero.pvpWins + 1,
      magicBalance: hero.magicBalance - pvpCost + PVP_REWARD,
    }).where(eq(heroesTable.telegramId, userId));

    await db.update(heroesTable).set({
      pvpLosses: opponent.pvpLosses + 1,
      isInjured: true,
    }).where(eq(heroesTable.telegramId, opponent.telegramId));

    // Quest
    const quest = await getOrCreateQuestProgress(userId);
    if (!quest.pvpWon) {
      await db.update(questProgressTable).set({ pvpWon: true, magicEarned: quest.magicEarned + QUEST_REWARDS.pvpWon })
        .where(eq(questProgressTable.id, quest.id));
      await db.update(heroesTable).set({ magicBalance: hero.magicBalance - pvpCost + PVP_REWARD + QUEST_REWARDS.pvpWon })
        .where(eq(heroesTable.telegramId, userId));
    }

    await db.insert(pvpLogsTable).values({
      attackerId: userId, defenderId: opponent.telegramId,
      attackerName: hero.username, defenderName: opponent.username,
      winnerId: userId, magicWon: PVP_REWARD,
    });

    await bot.sendMessage(chatId,
      `⚔️ *PvP Battle!*\n\n` +
      `${hero.heroEmoji} ${hero.username} (⚡${heroScore}) vs ${opponent.heroEmoji} ${opponent.username} (⚡${oppScore})\n\n` +
      `🏆 *YOU WIN!*\n` +
      `💰 +${formatMagic(PVP_REWARD)} $MAGIC\n` +
      `${opponent.username} is now injured!`,
      { parse_mode: "Markdown" }
    );
  } else {
    // Hero loses
    await db.update(heroesTable).set({
      pvpLosses: hero.pvpLosses + 1,
      isInjured: true,
    }).where(eq(heroesTable.telegramId, userId));

    await db.update(heroesTable).set({ pvpWins: opponent.pvpWins + 1 })
      .where(eq(heroesTable.telegramId, opponent.telegramId));

    await db.insert(pvpLogsTable).values({
      attackerId: userId, defenderId: opponent.telegramId,
      attackerName: hero.username, defenderName: opponent.username,
      winnerId: opponent.telegramId, magicWon: 0,
    });

    await bot.sendMessage(chatId,
      `⚔️ *PvP Battle!*\n\n` +
      `${hero.heroEmoji} ${hero.username} (⚡${heroScore}) vs ${opponent.heroEmoji} ${opponent.username} (⚡${oppScore})\n\n` +
      `💀 *You lost!* You're now injured.\n` +
      `Use /heal to recover (50,000 $MAGIC).`,
      { parse_mode: "Markdown" }
    );
  }
}

export async function handlePvpStats(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const recentFights = await db.select().from(pvpLogsTable)
    .where(eq(pvpLogsTable.attackerId, userId))
    .orderBy(sql`${pvpLogsTable.createdAt} desc`)
    .limit(5);

  const fightLines = recentFights.map(f => {
    const won = f.winnerId === userId;
    return `${won ? "✅" : "❌"} vs ${f.defenderName} — ${won ? `+${formatMagic(f.magicWon)}` : "loss"}`;
  }).join("\n");

  await bot.sendMessage(chatId,
    `⚔️ *PvP Stats*\n🏆 Wins: ${hero.pvpWins}  |  💀 Losses: ${hero.pvpLosses}\n\nRecent Fights:\n${fightLines || "None yet"}`,
    { parse_mode: "Markdown" }
  );
}

export async function handleArena(bot: TelegramBot, msg: TelegramBot.Message) {
  return handlePvp(bot, msg);
}
