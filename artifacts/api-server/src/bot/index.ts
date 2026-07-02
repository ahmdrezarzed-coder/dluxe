import { Telegraf, session } from "telegraf";
import type { BotContext } from "./context.js";
import type { SessionData } from "./session.js";
import { handleStart } from "./handlers/start.js";
import {
  handleViewPortfolio,
  handleCategoryWorks,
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
import { isAdmin } from "./helpers.js";
import { db, categoriesTable } from "@workspace/db";
import { logger } from "../lib/logger.js";

export function createBot(): Telegraf<BotContext> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is required");
  }

  const bot = new Telegraf<BotContext>(token);

  // In-memory session (per-user, cleared on restart — acceptable for single instance)
  bot.use(session({ defaultSession: (): SessionData => ({}) }));

  // ─── Commands ───────────────────────────────────────────────────
  bot.start(handleStart);

  // Let anyone discover their numeric Telegram ID (needed to set ADMIN_ID)
  bot.command("myid", async (ctx) => {
    const id = ctx.from?.id;
    const username = ctx.from?.username ? `@${ctx.from.username}` : "بدون username";
    await ctx.reply(
      `آی‌دی عددی شما: \`${id}\`\nUsername: ${username}\n\nبرای تنظیم دسترسی ادمین، این عدد را به عنوان ADMIN_ID در تنظیمات محیطی ذخیره کنید.`,
      { parse_mode: "Markdown" },
    );
  });

  bot.command("help", async (ctx) => {
    const admin = isAdmin(ctx);
    const text = admin
      ? `*دستورات ادمین:*\n\n/start — شروع\n/addwork — افزودن نمونه کار\n/myworks — مدیریت نمونه کارها\n/addcat — افزودن دسته‌بندی\n/portfolio — مشاهده نمونه کارها\n/myid — آی‌دی عددی من`
      : `*دستورات:*\n\n/start — شروع\n/portfolio — مشاهده نمونه کارها\n/help — راهنما`;
    await ctx.reply(text, { parse_mode: "Markdown" });
  });

  bot.command("portfolio", handleViewPortfolio);

  bot.command("addwork", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ شما دسترسی به این بخش ندارید."); return; }
    await handleAddWork(ctx);
  });

  bot.command("myworks", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ شما دسترسی به این بخش ندارید."); return; }
    await handleAdminWorks(ctx);
  });

  bot.command("addcat", async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.reply("⛔️ شما دسترسی به این بخش ندارید."); return; }
    await handleAddCategory(ctx);
  });

  // ─── Keyboard Button Handlers ────────────────────────────────────
  bot.hears("🎨 مشاهده نمونه کارها", async (ctx) => {
    const categories = await db.select().from(categoriesTable);
    if (categories.length === 0) {
      await showAllWorks(ctx);
    } else {
      await handleViewPortfolio(ctx);
    }
  });

  bot.hears("📂 دسته‌بندی‌ها", handleListCategories);

  bot.hears("ℹ️ درباره ما", async (ctx) => {
    await ctx.reply(
      "🎨 *درباره ما*\n\nما یک استودیو طراحی خلاقانه هستیم که با اشتیاق پروژه‌های بصری منحصربه‌فرد خلق می‌کنیم.\n\nبرای مشاهده نمونه کارها از منو استفاده کنید 👇",
      { parse_mode: "Markdown" },
    );
  });

  bot.hears("📞 تماس با ما", async (ctx) => {
    await ctx.reply(
      "📞 *تماس با ما*\n\nبرای مشاوره و سفارش پروژه با ما در ارتباط باشید:\n\n📱 @dluxestudio\\_ir",
      { parse_mode: "Markdown" },
    );
  });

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

  // ─── Inline Callback Actions ─────────────────────────────────────
  bot.action(/^cat_(\d+)$/, async (ctx) => {
    const catId = parseInt(ctx.match[1] ?? "0", 10);
    await handleCategoryWorks(ctx, catId);
  });

  bot.action(/^select_cat_(\d+)$/, async (ctx) => {
    const catId = parseInt(ctx.match[1] ?? "0", 10);
    await handleSelectCategory(ctx, catId);
  });

  bot.action(/^edit_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    const workId = parseInt(ctx.match[1] ?? "0", 10);
    await handleEditWork(ctx, workId);
  });

  bot.action(/^delete_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    const workId = parseInt(ctx.match[1] ?? "0", 10);
    await handleDeleteWork(ctx, workId);
  });

  bot.action(/^confirm_delete_(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { await ctx.answerCbQuery("⛔️ دسترسی ندارید"); return; }
    const workId = parseInt(ctx.match[1] ?? "0", 10);
    await handleConfirmDelete(ctx, workId);
  });

  bot.action("cancel_delete", async (ctx) => {
    await handleCancelDelete(ctx);
  });

  bot.action("noop", async (ctx) => {
    await ctx.answerCbQuery();
  });

  // ─── Message Handler (session steps + photos) ────────────────────
  bot.on("message", async (ctx) => {
    await handleSessionStep(ctx);
  });

  bot.catch((err: unknown) => {
    logger.error({ err }, "Bot error");
  });

  return bot;
}
