import { pgTable, text, serial, integer, bigint, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const depositsTable = pgTable("deposits", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull(),
  txHash: text("tx_hash").notNull().unique(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDepositSchema = createInsertSchema(depositsTable).omit({ id: true, createdAt: true });
export type InsertDeposit = z.infer<typeof insertDepositSchema>;
export type Deposit = typeof depositsTable.$inferSelect;

export const questProgressTable = pgTable("quest_progress", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull(),
  questDate: text("quest_date").notNull(),
  pvpWon: boolean("pvp_won").notNull().default(false),
  raidHit: boolean("raid_hit").notNull().default(false),
  itemUpgraded: boolean("item_upgraded").notNull().default(false),
  missionCompleted: boolean("mission_completed").notNull().default(false),
  magicEarned: bigint("magic_earned", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQuestProgressSchema = createInsertSchema(questProgressTable).omit({ id: true, createdAt: true });
export type InsertQuestProgress = z.infer<typeof insertQuestProgressSchema>;
export type QuestProgress = typeof questProgressTable.$inferSelect;

export const referralsTable = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerId: text("referrer_id").notNull(),
  referredId: text("referred_id").notNull().unique(),
  magicEarned: bigint("magic_earned", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReferralSchema = createInsertSchema(referralsTable).omit({ id: true, createdAt: true });
export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referralsTable.$inferSelect;
