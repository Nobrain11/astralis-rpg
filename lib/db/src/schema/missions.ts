import { pgTable, text, serial, integer, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const activeMissionsTable = pgTable("active_missions", {
  id: serial("id").primaryKey(),
  heroId: integer("hero_id").notNull(),
  telegramId: text("telegram_id").notNull(),
  difficulty: text("difficulty").notNull(),
  difficultyEmoji: text("difficulty_emoji").notNull(),
  xpMin: integer("xp_min").notNull(),
  xpMax: integer("xp_max").notNull(),
  magicBurned: bigint("magic_burned", { mode: "number" }).notNull(),
  durationHours: integer("duration_hours").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completesAt: timestamp("completes_at", { withTimezone: true }).notNull(),
  isCollected: integer("is_collected").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertActiveMissionSchema = createInsertSchema(activeMissionsTable).omit({ id: true, createdAt: true });
export type InsertActiveMission = z.infer<typeof insertActiveMissionSchema>;
export type ActiveMission = typeof activeMissionsTable.$inferSelect;
