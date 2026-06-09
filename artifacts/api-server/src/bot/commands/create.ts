import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable } from "@workspace/db";
import { getHero } from "../../lib/bot-helpers";
import { HERO_CLASSES, calcPowerScore, XP_PER_LEVEL } from "../../lib/game-constants";

const pendingCreation = new Map<string, string>();

export async function handleCreate(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const existing = await getHero(userId);
  if (existing) {
    await bot.sendMessage(chatId, `⚔️ You already have a hero: *${existing.heroEmoji} ${existing.username}* (Lv${existing.level} ${existing.heroClass}).\n\nUse /profile to view your hero card.`, { parse_mode: "Markdown" });
    return;
  }

  const keyboard: TelegramBot.InlineKeyboardMarkup = {
    inline_keyboard: [
      ...HERO_CLASSES.slice(0, 6).reduce<TelegramBot.InlineKeyboardButton[][]>((rows, c, i) => {
        if (i % 2 === 0) rows.push([]);
        rows[rows.length - 1]!.push({ text: `${c.emoji} ${c.name}`, callback_data: `choose_class_${c.name}` });
        return rows;
      }, []),
      // Last class on its own row if odd count
      ...(HERO_CLASSES.length % 2 !== 0
        ? [[{ text: `${HERO_CLASSES[HERO_CLASSES.length - 1]!.emoji} ${HERO_CLASSES[HERO_CLASSES.length - 1]!.name}`, callback_data: `choose_class_${HERO_CLASSES[HERO_CLASSES.length - 1]!.name}` }]]
        : []),
    ],
  };

  await bot.sendMessage(chatId,
    `✨ *Create Your Hero*\n\nChoose your class, adventurer! Each has unique strengths — choose wisely, you cannot change it later.\n\n` +
    HERO_CLASSES.map(c => `${c.emoji} *${c.name}* — ${c.role}`).join("\n"),
    { parse_mode: "Markdown", reply_markup: keyboard }
  );
}

export async function handleChooseClass(bot: TelegramBot, query: TelegramBot.CallbackQuery, className: string) {
  const chatId = query.message?.chat.id;
  const userId = String(query.from.id);
  if (!chatId) return;

  await bot.answerCallbackQuery(query.id);

  const heroClass = HERO_CLASSES.find(c => c.name === className);
  if (!heroClass) return;

  pendingCreation.set(userId, className);

  const caption =
    `${heroClass.emoji} *${heroClass.name}* selected!\n\n` +
    `_${heroClass.description}_\n\n` +
    `⚔️ ATK: ${heroClass.atk} | 🛡️ DEF: ${heroClass.def} | 🔮 MAG: ${heroClass.mag}\n` +
    `💨 SPD: ${heroClass.spd} | 🎯 CRIT: ${heroClass.crit}% | ❤️ HP: ${heroClass.hp}\n\n` +
    `Now send me your *hero name* (letters, numbers, underscore — 3–20 chars):`;

  const baseUrl = process.env["PUBLIC_BASE_URL"] ?? "";
  if (heroClass.image && baseUrl) {
    try {
      await bot.sendPhoto(chatId, `${baseUrl}/public/classes/${heroClass.image}`, {
        caption,
        parse_mode: "Markdown",
      });
      return;
    } catch {
      // Fall through to text message if photo fails
    }
  }

  await bot.sendMessage(chatId, caption, { parse_mode: "Markdown" });
}

export async function handleHeroName(bot: TelegramBot, msg: TelegramBot.Message): Promise<boolean> {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const className = pendingCreation.get(userId);
  if (!className) return false;

  const name = (msg.text ?? "").trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(name)) {
    await bot.sendMessage(chatId, "❌ Hero name must be 3–20 characters, letters/numbers/underscore only. Try again:");
    return true;
  }

  const heroClass = HERO_CLASSES.find(c => c.name === className)!;
  const xpRequired = XP_PER_LEVEL(1);

  const [hero] = await db.insert(heroesTable).values({
    telegramId: userId,
    username: name,
    heroClass: heroClass.name,
    heroEmoji: heroClass.emoji,
    hp: heroClass.hp,
    maxHp: heroClass.hp,
    atk: heroClass.atk,
    def: heroClass.def,
    mag: heroClass.mag,
    spd: heroClass.spd,
    crit: heroClass.crit,
    xpRequired,
    powerScore: calcPowerScore({ ...heroClass, level: 1 }),
  }).returning();

  pendingCreation.delete(userId);

  await bot.sendMessage(chatId,
    `🌌 *Hero Created!*\n\n` +
    `${heroClass.emoji} *${name}* — ${heroClass.name}\n` +
    `⭐ Level 1 | ❤️ HP: ${heroClass.hp}\n` +
    `⚔️ ATK: ${heroClass.atk} | 🛡️ DEF: ${heroClass.def} | 🔮 MAG: ${heroClass.mag}\n\n` +
    `Your journey begins! Use /mission to start your first mission and earn XP.\n` +
    `Deposit $MAGIC with /deposit to power your hero.`,
    { parse_mode: "Markdown" }
  );

  return true;
}
