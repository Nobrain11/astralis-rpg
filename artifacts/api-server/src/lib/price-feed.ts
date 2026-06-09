import { logger } from "./logger";
import { MAGIC_MINT } from "./game-constants";

// Cache price for 60 seconds to avoid hammering the API
let cachedPrice: number | null = null;
let cacheExpiry = 0;

export async function getMagicPriceUsd(): Promise<number | null> {
  const now = Date.now();
  if (cachedPrice !== null && now < cacheExpiry) return cachedPrice;

  try {
    const res = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${MAGIC_MINT}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) throw new Error(`DexScreener HTTP ${res.status}`);

    const data = await res.json() as {
      pairs?: Array<{ priceUsd?: string; liquidity?: { usd?: number } }>;
    };

    // Pick the pair with the highest liquidity
    const pairs = (data.pairs ?? [])
      .filter(p => p.priceUsd)
      .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));

    const price = pairs[0]?.priceUsd ? parseFloat(pairs[0].priceUsd) : null;
    if (price && price > 0) {
      cachedPrice = price;
      cacheExpiry = now + 60_000;
      logger.info({ price }, "$MAGIC price fetched from DexScreener");
      return price;
    }
    return null;
  } catch (err) {
    logger.warn({ err }, "Failed to fetch $MAGIC price from DexScreener");
    return null;
  }
}

// $3 USD = 25,000 magic points
export const USD_PER_TIER = 3;
export const POINTS_PER_TIER = 25_000;

export function usdToMagicPoints(usdAmount: number): number {
  const tiers = Math.floor(usdAmount / USD_PER_TIER);
  return tiers * POINTS_PER_TIER;
}

export async function tokensToMagicPoints(tokenAmount: number): Promise<{
  points: number;
  priceUsd: number | null;
  usdValue: number | null;
}> {
  const priceUsd = await getMagicPriceUsd();
  if (!priceUsd) {
    // Fallback: can't determine price, return 0 and let caller handle
    return { points: 0, priceUsd: null, usdValue: null };
  }
  const usdValue = tokenAmount * priceUsd;
  const points = usdToMagicPoints(usdValue);
  return { points, priceUsd, usdValue };
}
