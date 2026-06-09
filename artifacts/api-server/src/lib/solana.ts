import { Connection, PublicKey } from "@solana/web3.js";
import { logger } from "./logger";
import { SOLANA_RPC, TREASURY_WALLET, MAGIC_MINT } from "./game-constants";

const connection = new Connection(SOLANA_RPC, "confirmed");

export async function verifyMagicDeposit(txHash: string): Promise<{ valid: boolean; amount: number; sender: string }> {
  try {
    const tx = await connection.getParsedTransaction(txHash, { maxSupportedTransactionVersion: 0 });
    if (!tx || !tx.meta) return { valid: false, amount: 0, sender: "" };

    const instructions = tx.transaction.message.instructions;
    let amount = 0;
    let sender = "";

    for (const ix of instructions) {
      if ("parsed" in ix && ix.parsed) {
        const p = ix.parsed as {
          type?: string;
          info?: { destination?: string; mint?: string; tokenAmount?: { uiAmount?: number }; authority?: string; source?: string };
        };
        if (p.type === "transferChecked" || p.type === "transfer") {
          const info = p.info ?? {};
          const dest = info.destination ?? "";
          const mint = info.mint ?? "";
          if (dest === TREASURY_WALLET || mint === MAGIC_MINT) {
            amount = Math.floor((info.tokenAmount?.uiAmount ?? 0) * 1_000_000);
            sender = info.authority ?? info.source ?? "";
          }
        }
      }
    }

    return { valid: amount > 0, amount, sender };
  } catch (err) {
    logger.error({ err, txHash }, "Failed to verify Solana tx");
    return { valid: false, amount: 0, sender: "" };
  }
}
