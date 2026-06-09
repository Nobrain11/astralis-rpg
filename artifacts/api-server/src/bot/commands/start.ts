import TelegramBot from "node-telegram-bot-api";
import { getHero } from "../../lib/bot-helpers";
import { referralsTable } from "@workspace/db";
import { db } from "@workspace/db";

export async function handleStart(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const firstName = msg.from?.first_name ?? "Hero";

  const hero = await getHero(userId);

  // Handle referral
  const text = msg.text ?? "";
  const refMatch = text.match(/\/start ref_(\d+)/);
  if (refMatch && refMatch[1] && refMatch[1] !== userId && !hero) {
    await db.insert(referralsTable).values({ referrerId: refMatch[1], referredId: userId }).onConflictDoNothing();
  }

  const miniAppUrl = process.env["MINI_APP_URL"] ?? "https://t.me/your_bot/app";

  const keyboard: TelegramBot.InlineKeyboardMarkup = {
    inline_keyboard: [
      [{ text: "🎮 Open Mini App", web_app: { url: miniAppUrl } }],
      [
        { text: hero ? "⚔️ Profile" : "✨ Create Hero", callback_data: hero ? "profile" : "create" },
        { text: "🏆 Leaderboard", callback_data: "leaderboard" },
      ],
      [
        { text: "🗺️ Mission", callback_data: "mission" },
        { text: "⚔️ PvP Arena", callback_data: "pvp" },
      ],
      [
        { text: "🏰 Guilds", callback_data: "guild" },
        { text: "💰 Wallet", callback_data: "wallet" },
      ],
    ],
  };

  await bot.sendMessage(chatId,
    `🌌 *Welcome to ASTRALIS, ${firstName}!*\n\n` +
    `An epic RPG world powered by $MAGIC on Solana.\n\n` +
    `${hero ? `You already have a hero: *${hero.heroEmoji} ${hero.username}* (Lv${hero.level} ${hero.heroClass})` : "You don't have a hero yet. Use /create to begin your journey!"}\n\n` +
    `📖 *Commands:*\n` +
    `/create — Create your hero\n` +
    `/profile — Hero card\n` +
    `/mission — Start a mission\n` +
    `/pvp — Attack a player\n` +
    `/inventory — View items\n` +
    `/guild — Guild info\n` +
    `/quests — Daily quests\n` +
    `/wallet — $MAGIC wallet\n` +
    `/leaderboard — Top heroes`,
    { parse_mode: "Markdown", reply_markup: keyboard }
  );
}
