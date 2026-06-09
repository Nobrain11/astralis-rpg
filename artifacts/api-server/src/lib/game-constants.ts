export const HERO_CLASSES = [
  {
    name: "Warrior",
    emoji: "⚔️",
    description: "Fearless frontline fighter. High attack, balanced defense.",
    role: "Melee Damage Dealer",
    atk: 15, def: 10, mag: 3, spd: 8, crit: 5, hp: 140,
    image: null,
  },
  {
    name: "Arcane Mage",
    emoji: "🔮",
    description: "Masters of pure mana. Bend reality. Destroy limits.",
    role: "Burst Damage Dealer • High Magic • Low HP",
    atk: 8, def: 5, mag: 22, spd: 10, crit: 8, hp: 100,
    image: "arcane-mage-male.jpeg",
  },
  {
    name: "Crystal Archer",
    emoji: "🏹",
    description: "Silent as wind. Precise as light. The crystal never misses.",
    role: "Ranged Damage Dealer • High Agility • High Crit",
    atk: 12, def: 7, mag: 5, spd: 16, crit: 14, hp: 110,
    image: "crystal-archer-male.jpeg",
  },
  {
    name: "Crystalforged",
    emoji: "💎",
    description: "Living constructs of Astralis crystals and ancient magic.",
    role: "Frontline Tank • Protector • High Defense • Crowd Control",
    atk: 10, def: 22, mag: 8, spd: 5, crit: 3, hp: 185,
    image: "crystalforged.jpeg",
  },
  {
    name: "Shadow Rogue",
    emoji: "🌑",
    description: "Strikes from darkness. Gone before you feel the blade.",
    role: "Assassin • High Speed • High Crit",
    atk: 18, def: 6, mag: 4, spd: 20, crit: 16, hp: 105,
    image: null,
  },
  {
    name: "Draconid Warlord",
    emoji: "🐉",
    description: "Born of dragons. Made for war. The blood remembers what the world forgot.",
    role: "Frontline Bruiser • High HP • High Attack",
    atk: 20, def: 14, mag: 6, spd: 9, crit: 9, hp: 160,
    image: "draconid-warlord.jpeg",
  },
  {
    name: "Chronomancer",
    emoji: "⏳",
    description: "She heals not just wounds — she rewrites the moments that created them.",
    role: "Timeweaver • Healer • Support • Controller",
    atk: 9, def: 12, mag: 18, spd: 12, crit: 7, hp: 120,
    image: "chronomancer-female.jpeg",
  },
];

export const MISSIONS = [
  { difficulty: "Common",    emoji: "⬜", durationHours: 1,  xpMin: 50,   xpMax: 150,  magicCost: 100_000 },
  { difficulty: "Uncommon",  emoji: "🟢", durationHours: 3,  xpMin: 150,  xpMax: 300,  magicCost: 100_000 },
  { difficulty: "Rare",      emoji: "🔵", durationHours: 6,  xpMin: 300,  xpMax: 500,  magicCost: 100_000 },
  { difficulty: "Epic",      emoji: "🌌", durationHours: 12, xpMin: 750,  xpMax: 950,  magicCost: 100_000 },
  { difficulty: "Legendary", emoji: "🟡", durationHours: 24, xpMin: 1200, xpMax: 2000, magicCost: 100_000 },
];

export const UPGRADE_COSTS: Record<string, number> = {
  "Common":    50_000,
  "Uncommon":  150_000,
  "Rare":      400_000,
  "Epic":      1_000_000,
  "Legendary": 5_000_000,
};

export const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "MAX"];

export const ITEM_POOL = [
  // Weapons
  { name: "Apprentice Mana Blade", type: "Weapon",    statKey: "atk", base: 3 },
  { name: "Shadow Dagger",         type: "Weapon",    statKey: "atk", base: 4 },
  { name: "Crystal Bow",           type: "Weapon",    statKey: "atk", base: 4 },
  { name: "Arcane Conductor",      type: "Weapon",    statKey: "mag", base: 5 },
  { name: "Warlord Greatsword",    type: "Weapon",    statKey: "atk", base: 6 },
  { name: "Crystal Staff",         type: "Weapon",    statKey: "mag", base: 6 },
  // Armor
  { name: "Crystal Plate",         type: "Armor",     statKey: "def", base: 5 },
  { name: "Ranger Armor",          type: "Armor",     statKey: "def", base: 4 },
  { name: "Mage Crown",            type: "Armor",     statKey: "mag", base: 3 },
  { name: "Warlord Helmet",        type: "Armor",     statKey: "def", base: 6 },
  // Accessories
  { name: "Amulet of Astralis",    type: "Accessory", statKey: "spd", base: 3 },
  { name: "Ring of Power",         type: "Accessory", statKey: "atk", base: 2 },
  { name: "Phoenix Feather",       type: "Accessory", statKey: "crit",base: 3 },
  { name: "Elven Boots",           type: "Accessory", statKey: "spd", base: 4 },
  { name: "Mana Core",             type: "Accessory", statKey: "mag", base: 4 },
];

// $MAGIC economy (priced in token units, not USD)
export const HEAL_COST          = 50_000;
export const PVP_COST           = 50_000;
export const PVP_REWARD         = 100_000;
export const GUILD_CREATE_COST  = 1_000_000;
export const MARKET_LIST_COST   = 20_000;
export const RAID_COST          = 500_000;

export const QUEST_REWARDS = {
  pvpWon:            100_000,
  raidHit:           200_000,
  itemUpgraded:       75_000,
  missionCompleted:   50_000,
};

export const TREASURY_WALLET   = "JBUhpbUiv5n5xbYE6hYb3DriTC5Mta3H1jA3ozyaSiaX";
export const MAGIC_MINT        = process.env["MAGIC_MINT_ADDRESS"] ?? "Htg5dsESFUSRdtNQ42JCgkUx5ikH6sK54nfkWFVdpump";
export const SOLANA_RPC        = process.env["SOLANA_RPC_URL"]     ?? "https://api.mainnet-beta.solana.com";

export const XP_PER_LEVEL = (level: number) => Math.floor(100 * Math.pow(1.4, level - 1));

export function calcPowerScore(hero: {
  atk: number; def: number; mag: number; spd: number; crit: number; level: number;
}): number {
  return hero.atk + hero.def + hero.mag + hero.spd + hero.crit + hero.level * 5;
}
