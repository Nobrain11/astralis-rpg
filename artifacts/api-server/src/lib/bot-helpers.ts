import { db } from "@workspace/db";
import { heroesTable, questProgressTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { Hero } from "@workspace/db";
import { calcPowerScore, XP_PER_LEVEL } from "./game-constants";

export function getTodayDate(): string {
  return new Date().toISOString().split("T")[0]!;
}

export async function getHero(telegramId: string): Promise<Hero | null> {
  const [hero] = await db.select().from(heroesTable).where(eq(heroesTable.telegramId, telegramId));
  return hero ?? null;
}

export async function getOrCreateQuestProgress(telegramId: string) {
  const today = getTodayDate();
  const [existing] = await db.select().from(questProgressTable)
    .where(and(eq(questProgressTable.telegramId, telegramId), eq(questProgressTable.questDate, today)));
  if (existing) return existing;
  const [created] = await db.insert(questProgressTable).values({ telegramId, questDate: today }).returning();
  return created!;
}

export function buildProgressBar(current: number, max: number, length = 10): string {
  const filled = Math.round((current / max) * length);
  const empty = length - filled;
  return "█".repeat(filled) + "░".repeat(empty);
}

export function formatMagic(amount: number): string {
  return amount.toLocaleString();
}

export async function levelUpIfNeeded(hero: Hero): Promise<Hero> {
  let updated = { ...hero };
  let leveledUp = false;
  while (updated.xp >= updated.xpRequired) {
    updated.xp -= updated.xpRequired;
    updated.level += 1;
    updated.xpRequired = XP_PER_LEVEL(updated.level);
    updated.atk += 2;
    updated.def += 1;
    updated.mag += 1;
    updated.spd += 1;
    updated.maxHp += 10;
    updated.hp = updated.maxHp;
    updated.powerScore = calcPowerScore(updated);
    leveledUp = true;
  }
  if (leveledUp) {
    const [saved] = await db.update(heroesTable).set({
      level: updated.level, xp: updated.xp, xpRequired: updated.xpRequired,
      atk: updated.atk, def: updated.def, mag: updated.mag, spd: updated.spd,
      maxHp: updated.maxHp, hp: updated.hp, powerScore: updated.powerScore,
    }).where(eq(heroesTable.telegramId, hero.telegramId)).returning();
    return saved ?? updated;
  }
  return updated;
}

export function heroCard(hero: Hero): string {
  const xpBar = buildProgressBar(hero.xp, hero.xpRequired);
  const hpBar = buildProgressBar(hero.hp, hero.maxHp);
  const injuredTag = hero.isInjured ? "  🩹 INJURED" : "";
  return `╔══════════════════════╗
🌌 ASTRALIS HERO CARD
╚══════════════════════╝
${hero.heroEmoji} ${hero.username} — ${hero.heroClass}${injuredTag}
⭐ Level ${hero.level}  |  🆔 ${hero.telegramId}
❤️ HP  ${hpBar} ${hero.hp}/${hero.maxHp}
✨ XP  ${xpBar} ${hero.xp}/${hero.xpRequired}
⚔️ ATK ${hero.atk}   🛡️ DEF ${hero.def}
🔮 MAG ${hero.mag}   💨 SPD ${hero.spd}   🎯 CRIT ${hero.crit}%
⚔️ PvP: ${hero.pvpWins}W / ${hero.pvpLosses}L
💰 Balance: ${formatMagic(hero.magicBalance)} $MAGIC`;
}
