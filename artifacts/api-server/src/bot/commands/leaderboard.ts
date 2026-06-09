import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const MEDALS = ["🥇", "🥈", "🥉"];

export async function handleLeaderboard(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;

  const heroes = await db.select().from(heroesTable)
    .orderBy(desc(heroesTable.powerScore))
    .limit(15);

  if (heroes.length === 0) {
    await bot.sendMessage(chatId, "🏆 No heroes yet! Use /create to be the first.");
    return;
  }

  const lines = heroes.map((h, i) => {
    const medal = MEDALS[i] ?? `${i + 1}.`;
    return `${medal} ${h.heroEmoji} ${h.username} — Lv${h.level} ${h.heroClass} | ⚡${h.powerScore} | ⚔️${h.pvpWins}W`;
  });

  await bot.sendMessage(
    chatId,
    `🏆 *ASTRALIS Leaderboard*\n\n${lines.join("\n")}\n\nRise through the ranks, hero`,
    { parse_mode: "Markdown" }
  );
}

export async function handleTop(bot: TelegramBot, msg: TelegramBot.Message) {
  return handleLeaderboard(bot, msg);
}

export async function handleEnergy(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  await bot.sendMessage(chatId,
    `⚡ *Energy System*\n\nEnergy regenerates over time and is used for missions.\nCurrently at 100/100 ⚡\n\nStart a mission with /mission!`,
    { parse_mode: "Markdown" }
  );
}
