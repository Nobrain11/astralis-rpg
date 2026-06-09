import { Connection, PublicKey } from "@solana/web3.js";
import { logger } from "./logger";
import { SOLANA_RPC, TREASURY_WALLET, MAGIC_MINT } from "./game-constants";

export function getConnection(): Connection {
  return new Connection(SOLANA_RPC, "confirmed");
}

export interface TxVerifyResult {
  valid: boolean;
  tokenAmount: number;   // raw token units (already decimal-adjusted)
  sender: string;
  error?: string;
}

export async function verifyMagicDeposit(txHash: string): Promise<TxVerifyResult> {
  const connection = getConnection();
  try {
    const tx = await connection.getParsedTransaction(txHash, {
      maxSupportedTransactionVersion: 0,
      commitment: "confirmed",
    });

    if (!tx || !tx.meta) {
      return { valid: false, tokenAmount: 0, sender: "", error: "Transaction not found or not confirmed yet" };
    }

    const instructions = tx.transaction.message.instructions;
    let tokenAmount = 0;
    let sender = "";
    let foundTreasury = false;

    for (const ix of instructions) {
      if (!("parsed" in ix) || !ix.parsed) continue;
      const parsed = ix.parsed as {
        type?: string;
        info?: {
          destination?: string;
          source?: string;
          authority?: string;
          mint?: string;
          tokenAmount?: { uiAmount?: number; amount?: string; decimals?: number };
          amount?: string;
        };
      };

      const type = parsed.type ?? "";
      const info = parsed.info ?? {};

      if (type === "transferChecked" || type === "transfer") {
        const mint = info.mint ?? "";
        const dest = info.destination ?? "";

        // Check SPL token transfer to treasury
        if (mint === MAGIC_MINT && dest === TREASURY_WALLET) {
          tokenAmount = info.tokenAmount?.uiAmount ?? 0;
          sender = info.authority ?? info.source ?? "";
          foundTreasury = true;
        }

        // Also match if destination is the treasury (native SOL transfer won't have mint)
        if (!mint && dest === TREASURY_WALLET) {
          foundTreasury = true;
          sender = info.authority ?? info.source ?? "";
        }
      }
    }

    // Also check inner instructions
    if (!foundTreasury && tx.meta.innerInstructions) {
      for (const inner of tx.meta.innerInstructions) {
        for (const ix of inner.instructions) {
          if (!("parsed" in ix) || !ix.parsed) continue;
          const parsed = ix.parsed as {
            type?: string;
            info?: {
              destination?: string;
              source?: string;
              authority?: string;
              mint?: string;
              tokenAmount?: { uiAmount?: number };
            };
          };
          const type = parsed.type ?? "";
          const info = parsed.info ?? {};
          if ((type === "transferChecked" || type === "transfer") && info.mint === MAGIC_MINT) {
            if (info.destination === TREASURY_WALLET || info.source) {
              tokenAmount = info.tokenAmount?.uiAmount ?? 0;
              sender = info.authority ?? info.source ?? "";
              foundTreasury = true;
            }
          }
        }
      }
    }

    if (!foundTreasury || tokenAmount <= 0) {
      return {
        valid: false,
        tokenAmount: 0,
        sender,
        error: "No $MAGIC transfer to treasury found in this transaction",
      };
    }

    return { valid: true, tokenAmount, sender };
  } catch (err) {
    logger.error({ err, txHash }, "Failed to verify Solana tx");
    return { valid: false, tokenAmount: 0, sender: "", error: String(err) };
  }
}

// Get recent signatures for treasury wallet (used by auto-poller)
export async function getTreasuryRecentSignatures(limit = 20): Promise<string[]> {
  const connection = getConnection();
  try {
    const sigs = await connection.getSignaturesForAddress(
      new PublicKey(TREASURY_WALLET),
      { limit }
    );
    return sigs.map(s => s.signature);
  } catch (err) {
    logger.warn({ err }, "Failed to fetch treasury signatures");
    return [];
  }
}
