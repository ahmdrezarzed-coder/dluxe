import { Telegraf, session } from "telegraf";
import type { MiddlewareFn } from "telegraf";
import type { BotContext } from "./context.js";
import type { SessionData } from "./session.js";
import { handleStart } from "./handlers/start.js";
import {
  handleViewPortfolio,
  handleCategoryByName,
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
import {
  handleAddVendor,
  handleSelectVendorCategory,
  handleAdminVendors,
  handleDeleteVendor,
  handleConfirmDeleteVendor,
  handleCancelDeleteVendor,
  handleEditVendorName,
  handleVendorSessionStep,
} from "./handlers/vendor-admin.js";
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
import { mainMenuKeyboard, adminMenuKeyboard, MATERIAL_CATEGORY_LIST } from "./keyboards.js";
import { db, categoriesTable } from "@workspace/db";
import { logger } from "../lib/logger.js";

export function createBot(
  sessionMiddleware?: MiddlewareFn<BotContext>,
): Telegraf<BotContext> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is required");

  const bot = new Telegraf<BotContext>(token);
  bot.use(
    sessionMiddleware ?? session({ defaultSession: (): SessionData => ({}) }),
  );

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
      ? `*دستورات ادمین:*\n\n/start — شروع\n/addwork — افزودن نمونه کار\n/myworks — مدیریت نمونه کارها\n/addcat — افزودن دسته‌بندی\n/addvendor — افزودن فروشنده\n/myvendors — مدیریت فروشندگان\n/myid — آی‌دی عددی من`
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
  bot.command("addvendor", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ دسترسی ندارید."); return; }
    await handleAddVendor(ctx);
  });
  bot.command("myvendors", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ دسترسی ندارید."); return; }
    await handleAdminVendors(ctx);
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
  for (const cat of MATERIAL_CATEGORY_LIST) {
    bot.hears(cat, async (ctx) => { await handleMaterialCategory(ctx, cat); });
  }

  // ─── Back to main menu ────────────────────────────────────────────
  bot.hears("↩️ منوی اصلی", async (ctx) => {
    ctx.session.awaitingDirectMessage = false;
    const admin = isAdmin(ctx);
    await ctx.reply("🏠 منوی اصلی:", admin ? adminMenuKeyboard() : mainMenuKeyboard());
  });

  // ─── Admin: Works ─────────────────────────────────────────────────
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

  // ─── Admin: Vendors ───────────────────────────────────────────────
  bot.hears("➕ افزودن فروشنده", async (ctx) => {
    if (!isAdmin(ctx)) return;
    await handleAddVendor(ctx);
  });
  bot.hears("🏬 مدیریت فروشندگان", async (ctx) => {
    if (!isAdmin(ctx)) return;
    await handleAdminVendors(ctx);
  });

  // ─── Inline Callbacks: Works ──────────────────────────────────────
  bot.action(/^select_cat_(\d+)$/, async (ctx) => {
    await handleSelectCategory(ctx, parseInt(ctx.match[1] ?? "0", 10));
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

  // ─── Inline Callbacks: Vendors ────────────────────────────────────
  bot.action(/^vcat_(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleSelectVendorCategory(ctx, ctx.match[1] ?? "");
  });
  bot.action(/^vedit_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleEditVendorName(ctx, parseInt(ctx.match[1] ?? "0", 10));
  });
  bot.action(/^vdelete_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleDeleteVendor(ctx, parseInt(ctx.match[1] ?? "0", 10));
  });
  bot.action(/^vconfirm_delete_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    await handleConfirmDeleteVendor(ctx, parseInt(ctx.match[1] ?? "0", 10));
  });
  bot.action("vcancel_delete", handleCancelDeleteVendor);
  bot.action("noop", async (ctx) => { await ctx.answerCbQuery(); });

  // ─── Message Handler ──────────────────────────────────────────────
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

    // 3. Vendor admin session steps
    const vendorHandled = await handleVendorSessionStep(ctx);
    if (vendorHandled) return;

    // 4. Work/category admin session steps
    await handleSessionStep(ctx);
  });

  bot.catch((err: unknown) => {
    logger.error({ err }, "Bot error");
  });

  return bot;
}
