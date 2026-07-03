import { Telegraf, session } from "telegraf";
import type { BotContext } from "./context.js";
import type { SessionData } from "./session.js";
import { handleStart } from "./handlers/start.js";
import {
  handleViewPortfolio,
  handleCategoryByName,
  handleListCategories,
  showAllWorks,
} from "./handlers/portfolio.js";
import {
  handleAddWork,
  handleAddCategory,
  handleAdminWorks,
  handleDeleteWork,
  handleConfirmDelete,
  handleCancelDelete,
  handleEditWork,
  handleSessionStep,
  handleSelectCategory,
} from "./handlers/admin.js";
import { handleAbout } from "./handlers/about.js";
import { handleContact } from "./handlers/contact.js";
import { handleDirectContact, forwardDirectMessage } from "./handlers/direct.js";
import {
  handleServices,
  handleServicesCalc,
  handleServicesTariff,
} from "./handlers/services.js";
import { handleMaterials, handleMaterialCategory } from "./handlers/materials.js";
import { isAdmin } from "./helpers.js";
import { mainMenuKeyboard, adminMenuKeyboard } from "./keyboards.js";
import { db, categoriesTable } from "@workspace/db";
import { logger } from "../lib/logger.js";

const MATERIAL_CATEGORIES = [
  "🛋️ دکوراسیون داخلی",
  "🚪 درب و پنجره",
  "🧱 مصالح ساختمانی",
  "🔧 آهن آلات",
  "🔩 تأسیسات ساختمانی",
];

export function createBot(): Telegraf<BotContext> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is required");

  const bot = new Telegraf<BotContext>(token);
  bot.use(session({ defaultSession: (): SessionData => ({}) }));

  // ─── Commands ────────────────────────────────────────────────────
  bot.start(handleStart);

  bot.command("myid", async (ctx) => {
    const id = ctx.from?.id;
    const username = ctx.from?.username ? `@${ctx.from.username}` : "بدون username";
    await ctx.reply(
      `آی‌دی عددی شما: \`${id}\`\nUsername: ${username}`,
      { parse_mode: "Markdown" },
    );
  });

  bot.command("help", async (ctx) => {
    const admin = isAdmin(ctx);
    const text = admin
      ? `*دستورات ادمین:*\n\n/start — شروع\n/addwork — افزودن نمونه کار\n/myworks — مدیریت نمونه کارها\n/addcat — افزودن دسته‌بندی\n/myid — آی‌دی عددی من`
      : `*دستورات:*\n\n/start — شروع\n/help — راهنما`;
    await ctx.reply(text, { parse_mode: "Markdown" });
  });

  bot.command("addwork", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ دسترسی ندارید."); return; }
    await handleAddWork(ctx);
  });
  bot.command("myworks", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ دسترسی ندارید."); return; }
    await handleAdminWorks(ctx);
  });
  bot.command("addcat", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ دسترسی ندارید."); return; }
    await handleAddCategory(ctx);
  });

  // ─── Main Menu Buttons ────────────────────────────────────────────
  bot.hears("ℹ️ درباره ما", handleAbout);
  bot.hears("📱 ارتباط با ما", handleContact);
  bot.hears("🔑 تماس مستقیم", handleDirectContact);

  bot.hears("🗂️ نمونه کارها", async (ctx) => {
    const categories = await db.select().from(categoriesTable);
    if (categories.length === 0) await showAllWorks(ctx);
    else await handleViewPortfolio(ctx);
  });

  bot.hears("🏗️ خدمات مهندسی", handleServices);
  bot.hears("🏪 مصالح فروشان برتر", handleMaterials);

  // ─── Services Submenu ─────────────────────────────────────────────
  bot.hears("🧮 محاسبه خدمات مهندسی", handleServicesCalc);
  bot.hears("📋 تعرفه خدمات مهندسی", handleServicesTariff);

  // ─── Materials Submenu ────────────────────────────────────────────
  for (const cat of MATERIAL_CATEGORIES) {
    bot.hears(cat, async (ctx) => { await handleMaterialCategory(ctx, cat); });
  }

  // ─── Back to main menu ────────────────────────────────────────────
  bot.hears("↩️ منوی اصلی", async (ctx) => {
    ctx.session.awaitingDirectMessage = false;
    const admin = isAdmin(ctx);
    await ctx.reply("🏠 منوی اصلی:", admin ? adminMenuKeyboard() : mainMenuKeyboard());
  });

  // ─── Admin Keyboard Buttons ───────────────────────────────────────
  bot.hears("➕ افزودن نمونه کار", async (ctx) => {
    if (!isAdmin(ctx)) return;
    await handleAddWork(ctx);
  });
  bot.hears("🗂 مدیریت نمونه کارها", async (ctx) => {
    if (!isAdmin(ctx)) return;
    await handleAdminWorks(ctx);
  });
  bot.hears("📁 مدیریت دسته‌بندی‌ها", async (ctx) => {
    if (!isAdmin(ctx)) return;
    await handleAddCategory(ctx);
  });

  // ─── Inline Callback Actions ──────────────────────────────────────
  bot.action(/^select_cat_(\d+)$/, async (ctx) => {
    const catId = parseInt(ctx.match[1] ?? "0", 10);
    await handleSelectCategory(ctx, catId);
  });
  bot.action(/^edit_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleEditWork(ctx, parseInt(ctx.match[1] ?? "0", 10));
  });
  bot.action(/^delete_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleDeleteWork(ctx, parseInt(ctx.match[1] ?? "0", 10));
  });
  bot.action(/^confirm_delete_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleConfirmDelete(ctx, parseInt(ctx.match[1] ?? "0", 10));
  });
  bot.action("cancel_delete", handleCancelDelete);
  bot.action("noop", async (ctx) => { await ctx.answerCbQuery(); });

  // ─── Message Handler ──────────────────────────────────────────────
  // Priority: direct message mode → portfolio category match → admin session steps
  bot.on("message", async (ctx) => {
    // 1. Direct contact forwarding mode
    if (ctx.session.awaitingDirectMessage) {
      const handled = await forwardDirectMessage(ctx);
      if (handled) return;
    }

    // 2. Portfolio category name match (reply keyboard navigation)
    const text = ctx.message && "text" in ctx.message ? ctx.message.text : null;
    if (text) {
      const catHandled = await handleCategoryByName(ctx, text);
      if (catHandled) return;
    }

    // 3. Admin session steps (add work, add category, etc.)
    await handleSessionStep(ctx);
  });

  bot.catch((err: unknown) => {
    logger.error({ err }, "Bot error");
  });

  return bot;
}
