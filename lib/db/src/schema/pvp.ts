import { pgTable, text, serial, integer, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pvpLogsTable = pgTable("pvp_logs", {
  id: serial("id").primaryKey(),
  attackerId: text("attacker_id").notNull(),
  defenderId: text("defender_id").notNull(),
  attackerName: text("attacker_name").notNull(),
  defenderName: text("defender_name").notNull(),
  winnerId: text("winner_id").notNull(),
  magicWon: bigint("magic_won", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPvpLogSchema = createInsertSchema(pvpLogsTable).omit({ id: true, createdAt: true });
export type InsertPvpLog = z.infer<typeof insertPvpLogSchema>;
export type PvpLog = typeof pvpLogsTable.$inferSelect;
