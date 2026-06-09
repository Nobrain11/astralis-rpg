import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable, itemsTable, questProgressTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getHero, getOrCreateQuestProgress } from "../../lib/bot-helpers";
import { UPGRADE_COSTS, RARITY_ORDER, QUEST_REWARDS } from "../../lib/game-constants";

export async function handleInventory(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const items = await db.select().from(itemsTable).where(eq(itemsTable.telegramId, userId));
  if (items.length === 0) {
    await bot.sendMessage(chatId, "🎒 Your inventory is empty.\n\nComplete missions to earn loot!");
    return;
  }

  const lines = items.map((item, i) => {
    const equip = item.isEquipped ? " ✅" : "";
    const listed = item.isListed ? " 🛒" : "";
    return `${i + 1}. ${item.name} [${item.rarity}] Lv${item.level} — +${item.statValue} ${item.statKey}${equip}${listed}`;
  });

  await bot.sendMessage(chatId,
    `🎒 *Inventory (${items.length} items)*\n\n${lines.join("\n")}\n\n` +
    `Use /equip <name> to equip\nUse /upgrade <name> to upgrade`,
    { parse_mode: "Markdown" }
  );
}

export async function handleEquip(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const args = (msg.text ?? "").replace("/equip", "").trim();

  if (!args) { await bot.sendMessage(chatId, "Usage: /equip <item name>"); return; }

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const items = await db.select().from(itemsTable).where(eq(itemsTable.telegramId, userId));
  const item = items.find(i => i.name.toLowerCase().includes(args.toLowerCase()));
  if (!item) { await bot.sendMessage(chatId, `❌ Item "${args}" not found in your inventory.`); return; }

  // Unequip same type
  const sameType = items.filter(i => i.type === item.type && i.isEquipped);
  for (const old of sameType) {
    await db.update(itemsTable).set({ isEquipped: false }).where(eq(itemsTable.id, old.id));
    const heroAsAny = hero as unknown as Record<string, number>;
    const oldVal = heroAsAny[old.statKey] ?? 0;
    await db.update(heroesTable).set({ [old.statKey]: Math.max(0, oldVal - old.statValue) })
      .where(eq(heroesTable.telegramId, userId));
  }

  await db.update(itemsTable).set({ isEquipped: true }).where(eq(itemsTable.id, item.id));
  const heroAsAny = hero as unknown as Record<string, number>;
  const curVal = heroAsAny[item.statKey] ?? 0;
  await db.update(heroesTable).set({ [item.statKey]: curVal + item.statValue })
    .where(eq(heroesTable.telegramId, userId));

  await bot.sendMessage(chatId, `✅ Equipped *${item.name}* (+${item.statValue} ${item.statKey})`, { parse_mode: "Markdown" });
}

export async function handleUpgrade(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const args = (msg.text ?? "").replace("/upgrade", "").trim();

  if (!args) {
    const costLines = Object.entries(UPGRADE_COSTS).map(([from, cost]) => {
      const toIdx = RARITY_ORDER.indexOf(from) + 1;
      const to = RARITY_ORDER[toIdx] ?? "MAX";
      return `${from} → ${to}: ${cost.toLocaleString()} $MAGIC`;
    });
    await bot.sendMessage(chatId,
      `⬆️ *Upgrade System*\nUsage: /upgrade <item name>\n\nUpgrade costs:\n${costLines.join("\n")}\nUpgrading increases stat value by +50%!`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const items = await db.select().from(itemsTable).where(eq(itemsTable.telegramId, userId));
  const item = items.find(i => i.name.toLowerCase().includes(args.toLowerCase()));
  if (!item) { await bot.sendMessage(chatId, `❌ Item "${args}" not found.`); return; }

  const rarityIdx = RARITY_ORDER.indexOf(item.rarity);
  if (rarityIdx === -1 || rarityIdx >= RARITY_ORDER.length - 1) {
    await bot.sendMessage(chatId, "❌ This item is already at MAX rarity!");
    return;
  }
  if (item.rarity === "MAX") { await bot.sendMessage(chatId, "❌ Already at MAX!"); return; }

  const cost = UPGRADE_COSTS[item.rarity];
  if (!cost) { await bot.sendMessage(chatId, "❌ Cannot upgrade this item further."); return; }

  if (hero.magicBalance < cost) {
    await bot.sendMessage(chatId, `❌ Not enough $MAGIC! Need ${cost.toLocaleString()} but have ${hero.magicBalance.toLocaleString()}`);
    return;
  }

  const newRarity = RARITY_ORDER[rarityIdx + 1]!;
  const newStatValue = Math.floor(item.statValue * 1.5);
  const newLevel = item.level + 1;

  await db.update(itemsTable).set({ rarity: newRarity, statValue: newStatValue, level: newLevel })
    .where(eq(itemsTable.id, item.id));
  await db.update(heroesTable).set({
    magicBalance: hero.magicBalance - cost,
    magicBurned: hero.magicBurned + cost,
  }).where(eq(heroesTable.telegramId, userId));

  // Quest
  const quest = await getOrCreateQuestProgress(userId);
  if (!quest.itemUpgraded) {
    await db.update(questProgressTable).set({ itemUpgraded: true, magicEarned: quest.magicEarned + QUEST_REWARDS.itemUpgraded })
      .where(eq(questProgressTable.id, quest.id));
    await db.update(heroesTable).set({ magicBalance: hero.magicBalance - cost + QUEST_REWARDS.itemUpgraded })
      .where(eq(heroesTable.telegramId, userId));
  }

  await bot.sendMessage(chatId,
    `⬆️ *Upgraded!*\n\n${item.name}: ${item.rarity} → *${newRarity}*\n` +
    `+${item.statValue} → *+${newStatValue}* ${item.statKey}\n` +
    `🔥 Burned: ${cost.toLocaleString()} $MAGIC`,
    { parse_mode: "Markdown" }
  );
}
