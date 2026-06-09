import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const itemsTable = pgTable("items", {
  id: serial("id").primaryKey(),
  heroId: integer("hero_id").notNull(),
  telegramId: text("telegram_id").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  rarity: text("rarity").notNull().default("Common"),
  statKey: text("stat_key").notNull(),
  statValue: integer("stat_value").notNull(),
  level: integer("level").notNull().default(1),
  isEquipped: boolean("is_equipped").notNull().default(false),
  isListed: boolean("is_listed").notNull().default(false),
  listPrice: integer("list_price"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertItemSchema = createInsertSchema(itemsTable).omit({ id: true, createdAt: true });
export type InsertItem = z.infer<typeof insertItemSchema>;
export type Item = typeof itemsTable.$inferSelect;
