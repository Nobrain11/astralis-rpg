import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable, depositsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getHero, formatMagic } from "../../lib/bot-helpers";
import { HEAL_COST, TREASURY_WALLET, MAGIC_MINT } from "../../lib/game-constants";
import { verifyMagicDeposit } from "../solana-verify";

export async function handleHeal(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }
  if (!hero.isInjured) { await bot.sendMessage(chatId, "💚 You're not injured! No need to heal."); return; }
  if (hero.magicBalance < HEAL_COST) {
    await bot.sendMessage(chatId, `❌ Healing costs ${formatMagic(HEAL_COST)} $MAGIC. You have ${formatMagic(hero.magicBalance)}.`);
    return;
  }

  await db.update(heroesTable).set({
    isInjured: false,
    hp: hero.maxHp,
    magicBalance: hero.magicBalance - HEAL_COST,
    magicBurned: hero.magicBurned + HEAL_COST,
  }).where(eq(heroesTable.telegramId, userId));

  await bot.sendMessage(chatId,
    `💊 *Healed!*\nYou paid ${formatMagic(HEAL_COST)} $MAGIC and are back to full health.\nUse /mission to continue your adventure.`,
    { parse_mode: "Markdown" }
  );
}

export async function handleWallet(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }

  await bot.sendMessage(chatId,
    `💎 *Your Wallet*\n\n` +
    `💰 Balance: *${formatMagic(hero.magicBalance)} $MAGIC*\n` +
    `🔥 Total Burned: ${formatMagic(hero.magicBurned)} $MAGIC\n` +
    `🔗 Linked Wallet: ${hero.walletAddress ?? "None — use /deposit to link"}\n\n` +
    `Use /deposit to add $MAGIC\nUse /verify <tx_hash> to confirm`,
    { parse_mode: "Markdown" }
  );
}

export async function handleBalance(bot: TelegramBot, msg: TelegramBot.Message) {
  return handleWallet(bot, msg);
}

export async function handleDeposit(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;

  await bot.sendMessage(chatId,
    `💎 *Deposit $MAGIC*\n\n` +
    `Send $MAGIC tokens to:\n\`${TREASURY_WALLET}\`\n\n` +
    `Token Mint: \`${MAGIC_MINT}\`\n\n` +
    `After sending, use:\n/verify <transaction_hash>\n\nYour $MAGIC will be credited automatically after verification.\n\n` +
    `💡 Tip: Send from your Solana wallet (Phantom, Backpack, etc.)`,
    { parse_mode: "Markdown" }
  );
}

export async function handleVerify(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const txHash = (msg.text ?? "").replace("/verify", "").trim();

  if (!txHash) { await bot.sendMessage(chatId, "Usage: /verify <transaction_hash>"); return; }

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  // Check if already processed
  const [existing] = await db.select().from(depositsTable).where(eq(depositsTable.txHash, txHash));
  if (existing?.verified) { await bot.sendMessage(chatId, "❌ This transaction has already been verified and credited."); return; }

  await bot.sendMessage(chatId, "⏳ Verifying your transaction on Solana...");

  const result = await verifyMagicDeposit(txHash);
  if (!result.valid || result.amount <= 0) {
    await bot.sendMessage(chatId,
      "❌ Could not verify this transaction.\n\nMake sure:\n• The tx is confirmed on Solana\n• You sent $MAGIC to the treasury wallet\n• The hash is correct"
    );
    return;
  }

  await db.insert(depositsTable).values({ telegramId: userId, txHash, amount: result.amount, verified: true }).onConflictDoNothing();
  await db.update(heroesTable).set({
    magicBalance: hero.magicBalance + result.amount,
    walletAddress: result.sender || hero.walletAddress,
  }).where(eq(heroesTable.telegramId, userId));

  await bot.sendMessage(chatId,
    `✅ *Deposit Verified!*\n\n💰 Credited: *+${formatMagic(result.amount)} $MAGIC*\n` +
    `New balance: ${formatMagic(hero.magicBalance + result.amount)} $MAGIC`,
    { parse_mode: "Markdown" }
  );
}

export async function handleBurnReport(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  await bot.sendMessage(chatId,
    `🔥 *Burn Report*\n\n${hero.heroEmoji} ${hero.username}\n` +
    `Total $MAGIC burned: *${formatMagic(hero.magicBurned)}*\n\n` +
    `🔥 Every action burns $MAGIC — missions, healing, upgrades, PvP all contribute to the deflationary economy.`,
    { parse_mode: "Markdown" }
  );
}

export async function handleReferral(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const botUsername = process.env["BOT_USERNAME"] ?? "AstralisBot";

  await bot.sendMessage(chatId,
    `🌌 *Your Referral Link*\n\n` +
    `https://t.me/${botUsername}?start=ref_${userId}\n\n` +
    `Earn *5%* of every $MAGIC top-up your friends make!\n` +
    `Share this link and grow your empire.`,
    { parse_mode: "Markdown" }
  );
}
