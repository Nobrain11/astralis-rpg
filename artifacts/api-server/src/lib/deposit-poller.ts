/**
 * Background poller: Every 60 seconds, checks the treasury wallet for new
 * incoming $MAGIC transactions. If the sender's wallet is linked to a user,
 * credits them automatically. Users can also use /verify <txhash> manually.
 */
import { db } from "@workspace/db";
import { heroesTable, depositsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getTreasuryRecentSignatures, verifyMagicDeposit } from "./solana";
import { tokensToMagicPoints } from "./price-feed";
import { logger } from "./logger";
import TelegramBot from "node-telegram-bot-api";

let bot: TelegramBot | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
const POLL_INTERVAL_MS = 60_000; // 1 minute

export function startDepositPoller(telegramBot: TelegramBot): void {
  bot = telegramBot;
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(pollTreasury, POLL_INTERVAL_MS);
  logger.info("Deposit poller started (60s interval)");
}

export function stopDepositPoller(): void {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
}

async function pollTreasury(): Promise<void> {
  try {
    const signatures = await getTreasuryRecentSignatures(30);
    for (const sig of signatures) {
      await processTxIfNew(sig);
    }
  } catch (err) {
    logger.warn({ err }, "Deposit poller error");
  }
}

export async function processTxIfNew(txHash: string): Promise<{
  credited: boolean;
  points: number;
  telegramId?: string;
}> {
  // Skip already-processed txs
  const [existing] = await db.select().from(depositsTable).where(eq(depositsTable.txHash, txHash));
  if (existing) return { credited: false, points: 0 };

  const result = await verifyMagicDeposit(txHash);
  if (!result.valid || result.tokenAmount <= 0) return { credited: false, points: 0 };

  // Find user by linked wallet address
  const [hero] = await db.select().from(heroesTable)
    .where(eq(heroesTable.walletAddress, result.sender));

  const { points, priceUsd, usdValue } = await tokensToMagicPoints(result.tokenAmount);

  // Record deposit regardless of whether we found a user (avoids double-processing)
  await db.insert(depositsTable).values({
    telegramId: hero?.telegramId ?? "unmatched",
    txHash,
    amount: points,
    verified: !!hero,
  }).onConflictDoNothing();

  if (!hero || points <= 0) {
    logger.info({ txHash, sender: result.sender, points }, "Deposit detected but no matching user wallet");
    return { credited: false, points };
  }

  // Credit the hero
  await db.update(heroesTable).set({
    magicBalance: hero.magicBalance + points,
  }).where(eq(heroesTable.telegramId, hero.telegramId));

  logger.info({ txHash, telegramId: hero.telegramId, points, usdValue }, "Auto-credited deposit");

  // Notify user via Telegram
  if (bot) {
    try {
      await bot.sendMessage(
        Number(hero.telegramId),
        `💰 *Deposit Auto-Detected!*\n\n` +
        `🔗 Tx: \`${txHash.slice(0, 16)}...\`\n` +
        `💵 Value: ~$${usdValue?.toFixed(2) ?? "?"} (@ $${priceUsd?.toFixed(6) ?? "?"}/token)\n` +
        `✨ Credited: *+${points.toLocaleString()} $MAGIC points*\n` +
        `💰 New balance: ${(hero.magicBalance + points).toLocaleString()} $MAGIC points`,
        { parse_mode: "Markdown" }
      );
    } catch (notifyErr) {
      logger.warn({ notifyErr }, "Failed to send deposit notification");
    }
  }

  return { credited: true, points, telegramId: hero.telegramId };
}
