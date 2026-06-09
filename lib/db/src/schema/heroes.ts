import { pgTable, text, serial, integer, bigint, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const heroesTable = pgTable("heroes", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull().unique(),
  username: text("username").notNull(),
  heroClass: text("hero_class").notNull(),
  heroEmoji: text("hero_emoji").notNull().default("⚔️"),
  level: integer("level").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  xpRequired: integer("xp_required").notNull().default(100),
  hp: integer("hp").notNull().default(100),
  maxHp: integer("max_hp").notNull().default(100),
  atk: integer("atk").notNull().default(10),
  def: integer("def").notNull().default(5),
  mag: integer("mag").notNull().default(3),
  spd: integer("spd").notNull().default(8),
  crit: integer("crit").notNull().default(5),
  powerScore: integer("power_score").notNull().default(75),
  magicBalance: bigint("magic_balance", { mode: "number" }).notNull().default(0),
  magicBurned: bigint("magic_burned", { mode: "number" }).notNull().default(0),
  walletAddress: text("wallet_address"),
  isInjured: boolean("is_injured").notNull().default(false),
  pvpWins: integer("pvp_wins").notNull().default(0),
  pvpLosses: integer("pvp_losses").notNull().default(0),
  missionsCompleted: integer("missions_completed").notNull().default(0),
  guildId: integer("guild_id"),
  energy: integer("energy").notNull().default(100),
  lastEnergyRefill: timestamp("last_energy_refill", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertHeroSchema = createInsertSchema(heroesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertHero = z.infer<typeof insertHeroSchema>;
export type Hero = typeof heroesTable.$inferSelect;
