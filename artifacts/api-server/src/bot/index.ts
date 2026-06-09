import TelegramBot from "node-telegram-bot-api";
import { logger } from "../lib/logger";
import { handleStart } from "./commands/start";
import { handleCreate, handleChooseClass, handleHeroName } from "./commands/create";
import { handleProfile, handleStats } from "./commands/profile";
import { handleMission, handleStartMission, handleCollect } from "./commands/mission";
import { handlePvp, handlePvpStats, handleArena } from "./commands/pvp";
import { handleInventory, handleEquip, handleUpgrade } from "./commands/inventory";
import { handleGuild, handleCreateGuild, handleJoinGuild, handleLeaveGuild, handleGuildList, handleRaid } from "./commands/guild";
import { handleHeal, handleWallet, handleBalance, handleDeposit, handleVerify, handleBurnReport, handleReferral } from "./commands/economy";
import { handleLeaderboard, handleTop, handleEnergy } from "./commands/leaderboard";
import { handleQuests, handleMarket, handleSell, handleBuy, handleCancelSale } from "./commands/quests";

let botInstance: TelegramBot | null = null;

export function createBot(token: string, webhookUrl?: string): TelegramBot {
  const useWebhook = !!webhookUrl;

  const bot = new TelegramBot(token, { polling: !useWebhook });
  botInstance = bot;

  // Set bot commands menu
  bot.setMyCommands([
    { command: "start", description: "Welcome screen" },
    { command: "create", description: "Create your hero" },
    { command: "profile", description: "Hero card" },
    { command: "stats", description: "Detailed statistics" },
    { command: "mission", description: "View & start missions" },
    { command: "collect", description: "Collect mission loot" },
    { command: "inventory", description: "View items" },
    { command: "equip", description: "Equip an item" },
    { command: "upgrade", description: "Upgrade an item" },
    { command: "pvp", description: "Attack a random player" },
    { command: "arena", description: "PvP arena" },
    { command: "pvpstats", description: "PvP win/loss record" },
    { command: "heal", description: "Heal if injured" },
    { command: "wallet", description: "Your $MAGIC wallet" },
    { command: "balance", description: "View $MAGIC balance" },
    { command: "deposit", description: "Add Magic Points" },
    { command: "verify", description: "Verify on-chain deposit" },
    { command: "burnreport", description: "Burn statistics" },
    { command: "guild", description: "View your guild" },
    { command: "createguild", description: "Create a guild" },
    { command: "joinguild", description: "Join a guild" },
    { command: "leaveguild", description: "Leave guild" },
    { command: "guildlist", description: "Browse guilds" },
    { command: "raid", description: "Guild raid boss" },
    { command: "quests", description: "Daily quests" },
    { command: "market", description: "Browse marketplace" },
    { command: "sell", description: "List item for sale" },
    { command: "buy", description: "Buy a market listing" },
    { command: "cancelsale", description: "Remove your listing" },
    { command: "leaderboard", description: "Top 15 heroes" },
    { command: "top", description: "Hall of Fame" },
    { command: "energy", description: "Check energy" },
    { command: "referral", description: "Your referral link" },
  ]).catch(err => logger.warn({ err }, "Failed to set bot commands"));

  // ─── Message handler ───────────────────────────────────────────────
  bot.on("message", async (msg) => {
    if (!msg.text) return;
    const text = msg.text;

    try {
      // Check if user is in hero name creation flow
      if (!text.startsWith("/")) {
        const handled = await handleHeroName(bot, msg);
        if (handled) return;
        return;
      }

      const cmd = text.split(" ")[0]!.split("@")[0]!.toLowerCase();

      switch (cmd) {
        case "/start": await handleStart(bot, msg); break;
        case "/create": await handleCreate(bot, msg); break;
        case "/profile": await handleProfile(bot, msg); break;
        case "/stats": await handleStats(bot, msg); break;
        case "/mission": await handleMission(bot, msg); break;
        case "/collect": await handleCollect(bot, msg); break;
        case "/inventory": await handleInventory(bot, msg); break;
        case "/equip": await handleEquip(bot, msg); break;
        case "/upgrade": await handleUpgrade(bot, msg); break;
        case "/pvp": await handlePvp(bot, msg); break;
        case "/arena": await handleArena(bot, msg); break;
        case "/pvpstats": await handlePvpStats(bot, msg); break;
        case "/heal": await handleHeal(bot, msg); break;
        case "/wallet": await handleWallet(bot, msg); break;
        case "/balance": await handleBalance(bot, msg); break;
        case "/deposit": await handleDeposit(bot, msg); break;
        case "/verify": await handleVerify(bot, msg); break;
        case "/burnreport": await handleBurnReport(bot, msg); break;
        case "/referral": await handleReferral(bot, msg); break;
        case "/guild": await handleGuild(bot, msg); break;
        case "/createguild": await handleCreateGuild(bot, msg); break;
        case "/joinguild": await handleJoinGuild(bot, msg); break;
        case "/leaveguild": await handleLeaveGuild(bot, msg); break;
        case "/guildlist": await handleGuildList(bot, msg); break;
        case "/raid": await handleRaid(bot, msg); break;
        case "/quests": await handleQuests(bot, msg); break;
        case "/market": await handleMarket(bot, msg); break;
        case "/sell": await handleSell(bot, msg); break;
        case "/buy": await handleBuy(bot, msg); break;
        case "/cancelsale": await handleCancelSale(bot, msg); break;
        case "/leaderboard": await handleLeaderboard(bot, msg); break;
        case "/top": await handleTop(bot, msg); break;
        case "/energy": await handleEnergy(bot, msg); break;
        default:
          await bot.sendMessage(msg.chat.id, "❓ Unknown command. Use /start to see all commands.");
      }
    } catch (err) {
      logger.error({ err, cmd: text }, "Error handling bot message");
      try {
        await bot.sendMessage(msg.chat.id, "⚠️ Something went wrong. Please try again.");
      } catch {}
    }
  });

  // ─── Callback query handler ─────────────────────────────────────────
  bot.on("callback_query", async (query) => {
    const data = query.data ?? "";
    try {
      if (data === "create") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handleCreate(bot, fakeMsg as TelegramBot.Message);
      } else if (data === "profile") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handleProfile(bot, fakeMsg as TelegramBot.Message);
      } else if (data === "leaderboard") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handleLeaderboard(bot, fakeMsg as TelegramBot.Message);
      } else if (data === "mission") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handleMission(bot, fakeMsg as TelegramBot.Message);
      } else if (data === "pvp") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handlePvp(bot, fakeMsg as TelegramBot.Message);
      } else if (data === "guild") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handleGuild(bot, fakeMsg as TelegramBot.Message);
      } else if (data === "wallet") {
        const fakeMsg = { ...query.message!, from: query.from };
        await handleWallet(bot, fakeMsg as TelegramBot.Message);
      } else if (data.startsWith("choose_class_")) {
        const className = data.replace("choose_class_", "");
        await handleChooseClass(bot, query, className);
      } else if (data.startsWith("start_mission_")) {
        const difficulty = data.replace("start_mission_", "");
        await handleStartMission(bot, query, difficulty);
      } else {
        await bot.answerCallbackQuery(query.id);
      }
    } catch (err) {
      logger.error({ err, data }, "Error handling callback query");
      try { await bot.answerCallbackQuery(query.id, { text: "⚠️ Error occurred" }); } catch {}
    }
  });

  bot.on("polling_error", (err) => {
    logger.error({ err }, "Telegram polling error");
  });

  logger.info("Telegram bot initialized");
  return bot;
}

export function getBot(): TelegramBot | null {
  return botInstance;
}
