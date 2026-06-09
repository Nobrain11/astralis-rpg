import { pgTable, text, serial, integer, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const guildsTable = pgTable("guilds", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  tag: text("tag").notNull(),
  leaderId: text("leader_id").notNull(),
  leaderName: text("leader_name").notNull(),
  memberCount: integer("member_count").notNull().default(1),
  totalPower: integer("total_power").notNull().default(0),
  magicVault: bigint("magic_vault", { mode: "number" }).notNull().default(0),
  raidBossHp: integer("raid_boss_hp").notNull().default(0),
  raidBossMaxHp: integer("raid_boss_max_hp").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertGuildSchema = createInsertSchema(guildsTable).omit({ id: true, createdAt: true });
export type InsertGuild = z.infer<typeof insertGuildSchema>;
export type Guild = typeof guildsTable.$inferSelect;
