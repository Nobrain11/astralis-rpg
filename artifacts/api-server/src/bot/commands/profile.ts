import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { itemsTable, guildsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getHero, heroCard, buildProgressBar } from "../../lib/bot-helpers";

export async function handleProfile(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) {
    await bot.sendMessage(chatId, "❌ You don't have a hero yet! Use /create to begin.");
    return;
  }

  const items = await db.select().from(itemsTable).where(eq(itemsTable.telegramId, userId));
  const equipped = items.filter(i => i.isEquipped);
  let guildName = "None — /joinguild";
  if (hero.guildId) {
    const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, hero.guildId));
    if (guild) guildName = guild.name;
  }

  const equippedText = equipped.length > 0
    ? equipped.map(i => `🟢 ${i.name} Lv${i.level} (+${i.statValue} ${i.statKey})`).join("\n")
    : "None equipped";

  const missionStatus = "✅ Ready — /mission";

  const card = heroCard(hero);
  const full = `${card}
🧤 Equipped: ${equippedText}
🏰 Guild: ${guildName}
🗺️ Status: ${missionStatus}
📦 Items: ${items.length}  |  🗺️ Missions: ${hero.missionsCompleted}
🔥 $MAGIC burned: ${hero.magicBurned.toLocaleString()}`;

  await bot.sendMessage(chatId, full, { parse_mode: "Markdown" });
}

export async function handleStats(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) {
    await bot.sendMessage(chatId, "❌ You don't have a hero yet! Use /create to begin.");
    return;
  }

  const hpBar = buildProgressBar(hero.hp, hero.maxHp);
  const xpBar = buildProgressBar(hero.xp, hero.xpRequired);

  await bot.sendMessage(chatId,
    `📊 *${hero.heroEmoji} ${hero.username} — Stats*\n` +
    `🎖️ Level ${hero.level} — ${hero.xp}/${hero.xpRequired} XP\n` +
    `⚡ Power Score: ${hero.powerScore}\n` +
    `❤️ HP: ${hpBar} ${hero.hp}/${hero.maxHp}\n` +
    `⚔️ ATK: ${hero.atk}\n` +
    `🛡️ DEF: ${hero.def}\n` +
    `🔮 MAG: ${hero.mag}\n` +
    `💨 SPD: ${hero.spd}\n` +
    `🎯 CRIT: ${hero.crit}%\n` +
    `📦 Items: ${hero.missionsCompleted}  |  🗺️ Missions: ${hero.missionsCompleted}\n` +
    `🔥 $MAGIC burned: ${hero.magicBurned.toLocaleString()}\n` +
    `⚔️ PvP: ${hero.pvpWins}W / ${hero.pvpLosses}L`,
    { parse_mode: "Markdown" }
  );
}
