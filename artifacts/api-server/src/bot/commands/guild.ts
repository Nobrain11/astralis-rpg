import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable, guildsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { getHero, formatMagic } from "../../lib/bot-helpers";
import { GUILD_CREATE_COST } from "../../lib/game-constants";

export async function handleGuild(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }
  if (!hero.guildId) {
    await bot.sendMessage(chatId,
      "🏰 You're not in a guild.\n\n/createguild <name> <tag> — Create one (1,000,000 $MAGIC)\n/joinguild <name> — Join an existing guild\n/guildlist — Browse guilds"
    );
    return;
  }

  const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, hero.guildId));
  if (!guild) { await bot.sendMessage(chatId, "❌ Guild not found."); return; }

  await bot.sendMessage(chatId,
    `🏰 *${guild.name}* [${guild.tag}]\n` +
    `👑 Leader: ${guild.leaderName}\n` +
    `👥 Members: ${guild.memberCount}\n` +
    `⚡ Total Power: ${guild.totalPower}\n` +
    `💰 Vault: ${formatMagic(guild.magicVault)} $MAGIC\n\n` +
    `Use /raid to attack the guild boss!`,
    { parse_mode: "Markdown" }
  );
}

export async function handleCreateGuild(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const parts = (msg.text ?? "").split(/\s+/).slice(1);

  if (parts.length < 2) {
    await bot.sendMessage(chatId, "Usage: /createguild <name> <tag>\nExample: /createguild Astralis AST");
    return;
  }

  const [name, tag] = parts;
  if (!name || !tag) { await bot.sendMessage(chatId, "Usage: /createguild <name> <tag>"); return; }

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }
  if (hero.guildId) { await bot.sendMessage(chatId, "❌ You're already in a guild. Leave first with /leaveguild."); return; }
  if (hero.magicBalance < GUILD_CREATE_COST) {
    await bot.sendMessage(chatId, `❌ Creating a guild costs ${formatMagic(GUILD_CREATE_COST)} $MAGIC. You have ${formatMagic(hero.magicBalance)}.`);
    return;
  }

  const existing = await db.select().from(guildsTable).where(eq(guildsTable.name, name));
  if (existing.length > 0) { await bot.sendMessage(chatId, `❌ A guild named "${name}" already exists.`); return; }

  const [guild] = await db.insert(guildsTable).values({
    name, tag, leaderId: userId, leaderName: hero.username,
    memberCount: 1, totalPower: hero.powerScore,
  }).returning();

  if (!guild) { await bot.sendMessage(chatId, "❌ Failed to create guild."); return; }

  await db.update(heroesTable).set({
    guildId: guild.id,
    magicBalance: hero.magicBalance - GUILD_CREATE_COST,
    magicBurned: hero.magicBurned + GUILD_CREATE_COST,
  }).where(eq(heroesTable.telegramId, userId));

  await bot.sendMessage(chatId,
    `🏰 *Guild Created!*\n\n*${name}* [${tag}]\n👑 Leader: ${hero.username}\n💰 Cost: ${formatMagic(GUILD_CREATE_COST)} $MAGIC burned\n\nShare your guild! Others can join with /joinguild ${name}`,
    { parse_mode: "Markdown" }
  );
}

export async function handleJoinGuild(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const guildName = (msg.text ?? "").replace("/joinguild", "").trim();

  if (!guildName) { await bot.sendMessage(chatId, "Usage: /joinguild <guild name>"); return; }

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }
  if (hero.guildId) { await bot.sendMessage(chatId, "❌ Already in a guild. Leave with /leaveguild first."); return; }

  const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.name, guildName));
  if (!guild) { await bot.sendMessage(chatId, `❌ Guild "${guildName}" not found.`); return; }

  await db.update(heroesTable).set({ guildId: guild.id }).where(eq(heroesTable.telegramId, userId));
  await db.update(guildsTable).set({
    memberCount: guild.memberCount + 1,
    totalPower: guild.totalPower + hero.powerScore,
  }).where(eq(guildsTable.id, guild.id));

  await bot.sendMessage(chatId, `🏰 You joined *${guild.name}* [${guild.tag}]!`, { parse_mode: "Markdown" });
}

export async function handleLeaveGuild(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero || !hero.guildId) { await bot.sendMessage(chatId, "❌ You're not in a guild."); return; }

  const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, hero.guildId));
  await db.update(heroesTable).set({ guildId: null }).where(eq(heroesTable.telegramId, userId));
  if (guild) {
    await db.update(guildsTable).set({
      memberCount: Math.max(0, guild.memberCount - 1),
      totalPower: Math.max(0, guild.totalPower - hero.powerScore),
    }).where(eq(guildsTable.id, guild.id));
  }

  await bot.sendMessage(chatId, "✅ You left your guild.");
}

export async function handleGuildList(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;

  const guilds = await db.select().from(guildsTable).orderBy(desc(guildsTable.totalPower)).limit(10);
  if (guilds.length === 0) { await bot.sendMessage(chatId, "No guilds yet! Create one with /createguild <name> <tag>"); return; }

  const lines = guilds.map((g, i) => `${i + 1}. *${g.name}* [${g.tag}] — 👥${g.memberCount} | ⚡${g.totalPower}`);
  await bot.sendMessage(chatId, `🏰 *Guild Rankings*\n\n${lines.join("\n")}\n\nJoin a guild: /joinguild <name>`, { parse_mode: "Markdown" });
}

export async function handleRaid(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }
  if (!hero.guildId) { await bot.sendMessage(chatId, "❌ Join a guild first!"); return; }
  if (hero.magicBalance < 500_000) {
    await bot.sendMessage(chatId, "❌ Raid costs 500,000 $MAGIC. Top up with /deposit.");
    return;
  }

  const [guild] = await db.select().from(guildsTable).where(eq(guildsTable.id, hero.guildId));
  if (!guild) { await bot.sendMessage(chatId, "❌ Guild not found."); return; }

  // Spawn boss if none
  let bossHp = guild.raidBossHp;
  let bossMaxHp = guild.raidBossMaxHp;
  if (bossHp <= 0) {
    bossMaxHp = guild.memberCount * 500 + 2000;
    bossHp = bossMaxHp;
  }

  const dmg = hero.atk * 5 + hero.powerScore;
  bossHp = Math.max(0, bossHp - dmg);

  await db.update(heroesTable).set({
    magicBalance: hero.magicBalance - 500_000,
    magicBurned: hero.magicBurned + 500_000,
  }).where(eq(heroesTable.telegramId, userId));

  await db.update(guildsTable).set({ raidBossHp: bossHp, raidBossMaxHp: bossMaxHp }).where(eq(guildsTable.id, guild.id));

  const bossBar = "█".repeat(Math.round((bossHp / bossMaxHp) * 10)) + "░".repeat(10 - Math.round((bossHp / bossMaxHp) * 10));

  const bossDefeated = bossHp <= 0;
  let msg2 = `⚔️ *Guild Raid!*\n\nYou dealt ${dmg} damage to the raid boss!\n🐉 Boss HP: ${bossBar} ${bossHp}/${bossMaxHp}`;
  if (bossDefeated) {
    msg2 += "\n\n🏆 *BOSS DEFEATED!* Guild earns glory!";
    await db.update(guildsTable).set({ raidBossHp: 0, raidBossMaxHp: 0 }).where(eq(guildsTable.id, guild.id));
  }

  await bot.sendMessage(chatId, msg2, { parse_mode: "Markdown" });
}
