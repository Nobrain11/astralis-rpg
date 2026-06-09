import TelegramBot from "node-telegram-bot-api";
import { db } from "@workspace/db";
import { heroesTable, depositsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getHero, formatMagic } from "../../lib/bot-helpers";
import { HEAL_COST, TREASURY_WALLET, MAGIC_MINT } from "../../lib/game-constants";
import { processTxIfNew } from "../../lib/deposit-poller";
import { getMagicPriceUsd, USD_PER_TIER, POINTS_PER_TIER, tokensToMagicPoints } from "../../lib/price-feed";

export async function handleHeal(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }
  if (!hero.isInjured) { await bot.sendMessage(chatId, "💚 You're not injured! No need to heal."); return; }
  if (hero.magicBalance < HEAL_COST) {
    await bot.sendMessage(chatId, `❌ Healing costs ${formatMagic(HEAL_COST)} $MAGIC points. You have ${formatMagic(hero.magicBalance)}.\n\nTop up with /deposit`);
    return;
  }

  await db.update(heroesTable).set({
    isInjured: false,
    hp: hero.maxHp,
    magicBalance: hero.magicBalance - HEAL_COST,
    magicBurned: hero.magicBurned + HEAL_COST,
  }).where(eq(heroesTable.telegramId, userId));

  await bot.sendMessage(chatId,
    `💊 *Healed!*\nYou paid ${formatMagic(HEAL_COST)} $MAGIC points and are back to full health.\nUse /mission to continue your adventure.`,
    { parse_mode: "Markdown" }
  );
}

export async function handleWallet(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }

  const price = await getMagicPriceUsd();
  const priceStr = price ? `$${price.toFixed(6)}` : "unknown";

  await bot.sendMessage(chatId,
    `💎 *Your Wallet*\n\n` +
    `💰 Balance: *${formatMagic(hero.magicBalance)} $MAGIC points*\n` +
    `🔥 Total Burned: ${formatMagic(hero.magicBurned)} $MAGIC points\n` +
    `🔗 Linked Wallet: ${hero.walletAddress ? `\`${hero.walletAddress}\`` : "None"}\n\n` +
    `💵 $MAGIC price: *${priceStr}*\n` +
    `📦 Rate: *$${USD_PER_TIER} = ${formatMagic(POINTS_PER_TIER)} points*\n\n` +
    `Use /deposit to add $MAGIC points`,
    { parse_mode: "Markdown" }
  );
}

export async function handleBalance(bot: TelegramBot, msg: TelegramBot.Message) {
  return handleWallet(bot, msg);
}

export async function handleDeposit(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  const price = await getMagicPriceUsd();

  let tokensNeeded = "–";
  if (price && price > 0) {
    const tokens = USD_PER_TIER / price;
    tokensNeeded = tokens.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }

  const priceStr = price ? `$${price.toFixed(6)}` : "fetching...";

  await bot.sendMessage(chatId,
    `💎 *Deposit $MAGIC*\n\n` +
    `Send $MAGIC tokens to the treasury:\n\`${TREASURY_WALLET}\`\n\n` +
    `💵 Current price: *${priceStr}* per token\n` +
    `📦 Rate: *$${USD_PER_TIER} = ${formatMagic(POINTS_PER_TIER)} points*\n` +
    `🪙 ~${tokensNeeded} tokens = ${formatMagic(POINTS_PER_TIER)} points\n\n` +
    `*How it works:*\n` +
    `1️⃣ Send $MAGIC tokens to the address above\n` +
    `2️⃣ ${hero?.walletAddress ? "✅ Your wallet is linked — deposits auto-credit in ~1 minute!" : "Link your wallet: /verify <tx_hash> — your wallet auto-links on first verify"}\n\n` +
    `Or manually: /verify <transaction_hash>\n\n` +
    `Token mint: \`${MAGIC_MINT}\``,
    { parse_mode: "Markdown" }
  );
}

export async function handleVerify(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const txHash = (msg.text ?? "").replace("/verify", "").trim();

  if (!txHash) {
    await bot.sendMessage(chatId,
      "Usage: `/verify <transaction_hash>`\n\nGet the tx hash from your Solana wallet after sending $MAGIC to the treasury.",
      { parse_mode: "Markdown" }
    );
    return;
  }

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found. Use /create first."); return; }

  // Check already processed
  const [existing] = await db.select().from(depositsTable).where(eq(depositsTable.txHash, txHash));
  if (existing?.verified) {
    await bot.sendMessage(chatId, "❌ This transaction has already been verified and credited.");
    return;
  }

  const processingMsg = await bot.sendMessage(chatId, "⏳ Verifying on Solana... this takes a few seconds.");

  try {
    // Import verify directly here for manual flow (poller handles auto)
    const { verifyMagicDeposit } = await import("../../lib/solana");
    const result = await verifyMagicDeposit(txHash);

    if (!result.valid || result.tokenAmount <= 0) {
      await bot.editMessageText(
        `❌ *Verification failed*\n\n${result.error ?? "No $MAGIC transfer to treasury found."}\n\n` +
        `Make sure:\n• Transaction is confirmed on Solana\n• You sent $MAGIC to \`${TREASURY_WALLET}\`\n• The hash is correct`,
        { chat_id: chatId, message_id: processingMsg.message_id, parse_mode: "Markdown" }
      );
      return;
    }

    const { points, priceUsd, usdValue } = await tokensToMagicPoints(result.tokenAmount);

    if (points <= 0) {
      await bot.editMessageText(
        `⚠️ *Deposit too small*\n\n` +
        `You sent ${result.tokenAmount.toLocaleString()} tokens (~$${usdValue?.toFixed(4) ?? "?"}).\n` +
        `Minimum deposit is *$${USD_PER_TIER}* = ${formatMagic(POINTS_PER_TIER)} points.\n\n` +
        `Current price: $${priceUsd?.toFixed(6) ?? "unknown"} per token`,
        { chat_id: chatId, message_id: processingMsg.message_id, parse_mode: "Markdown" }
      );
      return;
    }

    // Record and credit
    await db.insert(depositsTable).values({
      telegramId: userId, txHash, amount: points, verified: true,
    }).onConflictDoNothing();

    await db.update(heroesTable).set({
      magicBalance: hero.magicBalance + points,
      walletAddress: result.sender || hero.walletAddress,
    }).where(eq(heroesTable.telegramId, userId));

    await bot.editMessageText(
      `✅ *Deposit Verified!*\n\n` +
      `🪙 Tokens received: ${result.tokenAmount.toLocaleString()}\n` +
      `💵 Value: ~$${usdValue?.toFixed(2) ?? "?"} (@ $${priceUsd?.toFixed(6) ?? "?"}/token)\n` +
      `✨ *+${formatMagic(points)} $MAGIC points* credited!\n` +
      `💰 New balance: *${formatMagic(hero.magicBalance + points)} $MAGIC points*\n\n` +
      `🔗 Wallet \`${result.sender.slice(0, 8)}...\` linked for auto-detection!`,
      { chat_id: chatId, message_id: processingMsg.message_id, parse_mode: "Markdown" }
    );
  } catch (err) {
    await bot.editMessageText(
      "⚠️ Verification error. Please try again in a moment.",
      { chat_id: chatId, message_id: processingMsg.message_id }
    );
  }
}

export async function handleBurnReport(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);

  const hero = await getHero(userId);
  if (!hero) { await bot.sendMessage(chatId, "❌ No hero found."); return; }

  const price = await getMagicPriceUsd();
  const burnedUsd = price ? (hero.magicBurned * price).toFixed(2) : "?";

  await bot.sendMessage(chatId,
    `🔥 *Burn Report*\n\n${hero.heroEmoji} ${hero.username}\n` +
    `Total $MAGIC burned: *${formatMagic(hero.magicBurned)}*\n` +
    `Approx USD burned: *~$${burnedUsd}*\n\n` +
    `🔥 Every action burns $MAGIC — missions, healing, upgrades, PvP all contribute to the deflationary economy.`,
    { parse_mode: "Markdown" }
  );
}

export async function handleReferral(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id ?? chatId);
  const botUsername = process.env["BOT_USERNAME"] ?? "AstralisRPGBot";

  await bot.sendMessage(chatId,
    `🌌 *Your Referral Link*\n\n` +
    `https://t.me/${botUsername}?start=ref_${userId}\n\n` +
    `Earn *5%* of every $MAGIC top-up your friends make!\n` +
    `Share this link and grow your empire.`,
    { parse_mode: "Markdown" }
  );
}
