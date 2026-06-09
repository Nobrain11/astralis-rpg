export const HERO_CLASSES = [
  { name: "Warrior", emoji: "⚔️", atk: 15, def: 10, mag: 3, spd: 8, crit: 5, hp: 140 },
  { name: "Mage", emoji: "🔮", atk: 8, def: 5, mag: 20, spd: 10, crit: 8, hp: 100 },
  { name: "Archer", emoji: "🏹", atk: 12, def: 7, mag: 5, spd: 15, crit: 12, hp: 110 },
  { name: "Tank", emoji: "🛡️", atk: 10, def: 20, mag: 2, spd: 5, crit: 3, hp: 180 },
  { name: "Shadow Rogue", emoji: "🌑", atk: 18, def: 6, mag: 4, spd: 18, crit: 15, hp: 105 },
  { name: "Draconid Warlord", emoji: "🐉", atk: 20, def: 12, mag: 8, spd: 10, crit: 10, hp: 150 },
  { name: "Crystalforged", emoji: "💎", atk: 12, def: 15, mag: 12, spd: 9, crit: 7, hp: 130 },
];

export const MISSIONS = [
  { difficulty: "Common", emoji: "⬜", durationHours: 1, xpMin: 50, xpMax: 150, magicCost: 100_000 },
  { difficulty: "Uncommon", emoji: "🟢", durationHours: 3, xpMin: 150, xpMax: 300, magicCost: 100_000 },
  { difficulty: "Rare", emoji: "🔵", durationHours: 6, xpMin: 300, xpMax: 500, magicCost: 100_000 },
  { difficulty: "Epic", emoji: "🌌", durationHours: 12, xpMin: 750, xpMax: 950, magicCost: 100_000 },
  { difficulty: "Legendary", emoji: "🟡", durationHours: 24, xpMin: 1200, xpMax: 2000, magicCost: 100_000 },
];

export const UPGRADE_COSTS: Record<string, number> = {
  "Common": 50_000,
  "Uncommon": 150_000,
  "Rare": 400_000,
  "Epic": 1_000_000,
  "Legendary": 5_000_000,
};

export const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "MAX"];

export const ITEM_POOL = [
  { name: "Iron Sword", type: "Weapon", statKey: "atk", base: 3 },
  { name: "Shadow Dagger", type: "Weapon", statKey: "atk", base: 4 },
  { name: "Dragon Lance", type: "Weapon", statKey: "atk", base: 6 },
  { name: "Steel Shield", type: "Armor", statKey: "def", base: 4 },
  { name: "Crystal Plate", type: "Armor", statKey: "def", base: 5 },
  { name: "Amulet of Astralis", type: "Accessory", statKey: "spd", base: 3 },
  { name: "Ring of Power", type: "Accessory", statKey: "atk", base: 2 },
  { name: "Mage's Tome", type: "Weapon", statKey: "mag", base: 5 },
  { name: "Elven Boots", type: "Armor", statKey: "spd", base: 4 },
  { name: "Phoenix Feather", type: "Accessory", statKey: "crit", base: 3 },
];

export const HEAL_COST = 50_000;
export const PVP_COST = 50_000;
export const PVP_REWARD = 100_000;
export const GUILD_CREATE_COST = 1_000_000;
export const MARKET_LIST_COST = 20_000;
export const RAID_COST = 500_000;

export const QUEST_REWARDS = {
  pvpWon: 100_000,
  raidHit: 200_000,
  itemUpgraded: 75_000,
  missionCompleted: 50_000,
};

export const TREASURY_WALLET = "JBUhpbUiv5n5xbYE6hYb3DriTC5Mta3H1jA3ozyaSiaX";
export const MAGIC_MINT = process.env["MAGIC_MINT_ADDRESS"] ?? "MAGIC_MINT_PLACEHOLDER";
export const SOLANA_RPC = process.env["SOLANA_RPC_URL"] ?? "https://api.mainnet-beta.solana.com";

export const XP_PER_LEVEL = (level: number) => Math.floor(100 * Math.pow(1.4, level - 1));

export function calcPowerScore(hero: { atk: number; def: number; mag: number; spd: number; crit: number; level: number }) {
  return hero.atk + hero.def + hero.mag + hero.spd + hero.crit + hero.level * 5;
}
