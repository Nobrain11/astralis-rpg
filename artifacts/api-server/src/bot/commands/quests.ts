import TelegramBot from "node-telegram-bot-api";
import { getHero, getOrCreateQuestProgress, formatMagic } from "../../lib/bot-helpers";
import { QUEST_REWARDS } from "../../lib/game-constants";

export async function handleQuests(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }

  const quest = await getOrCreateQuestProgress(userId);

  const check = (done: boolean) => done ? "✅" : "🔲";

  await bot.sendMessage(chatId,
    `📋 *Daily Quests*\nResets at midnight\n\n` +
    `${check(quest.pvpWon)} Win a PvP battle\n` +
    `💰 Reward: ${formatMagic(QUEST_REWARDS.pvpWon)} $MAGIC\n\n` +
    `${check(quest.raidHit)} Hit the guild raid boss\n` +
    `💰 Reward: ${formatMagic(QUEST_REWARDS.raidHit)} $MAGIC\n\n` +
    `${check(quest.itemUpgraded)} Upgrade an item\n` +
    `💰 Reward: ${formatMagic(QUEST_REWARDS.itemUpgraded)} $MAGIC\n\n` +
    `${check(quest.missionCompleted)} Complete a mission\n` +
    `💰 Reward: ${formatMagic(QUEST_REWARDS.missionCompleted)} $MAGIC\n\n` +
    `💰 Earned today: ${formatMagic(quest.magicEarned)} $MAGIC`,
    { parse_mode: "Markdown" }
  );
}

export async function handleMarket(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  await bot.sendMessage(chatId,
    `🛒 *Marketplace*\n\nList items for sale:\n/sell <item name> <price>\n\nBuy listed items:\n/buy <listing ID>\n\n/cancelsale — Remove your listing\n\nMarket listing costs 20,000 $MAGIC`,
    { parse_mode: "Markdown" }
  );
}

export async function handleSell(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  await bot.sendMessage(chatId, "🛒 Market listings coming soon! Stay tuned.");
}

export async function handleBuy(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  await bot.sendMessage(chatId, "🛒 Market listings coming soon! Stay tuned.");
}

export async function handleCancelSale(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  await bot.sendMessage(chatId, "🛒 Market listings coming soon! Stay tuned.");
}
