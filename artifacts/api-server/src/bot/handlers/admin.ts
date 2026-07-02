import { db, worksTable, categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { BotContext } from "../context.js";
import {
  skipKeyboard,
  cancelKeyboard,
  categorySelectKeyboard,
  confirmDeleteKeyboard,
  adminMenuKeyboard,
  adminWorkActionsKeyboard,
} from "../keyboards.js";
import { escapeMarkdownV2 } from "../helpers.js";
import { logger } from "../../lib/logger.js";

export async function handleAddWork(ctx: BotContext) {
  ctx.session = { step: "add_work_title", newWork: {} };
  await ctx.reply(
    "➕ افزودن نمونه کار جدید\n\nلطفاً عنوان نمونه کار را وارد کنید:",
    cancelKeyboard(),
  );
}

export async function handleAddCategory(ctx: BotContext) {
  ctx.session = { step: "add_cat_name", newCategory: {} };
  await ctx.reply(
    "📁 افزودن دسته‌بندی جدید\n\nلطفاً نام دسته‌بندی را وارد کنید:",
    cancelKeyboard(),
  );
}

export async function handleAdminWorks(ctx: BotContext) {
  const works = await db
    .select({ id: worksTable.id, title: worksTable.title })
    .from(worksTable)
    .orderBy(worksTable.sortOrder, worksTable.createdAt);

  if (works.length === 0) {
    await ctx.reply("هنوز هیچ نمونه کاری اضافه نشده است.", adminMenuKeyboard());
    return;
  }

  await ctx.reply(`📋 لیست نمونه کارها (${works.length} مورد)`);

  for (const work of works) {
    // Plain text — no parse_mode needed, so no escaping issues
    await ctx.reply(work.title, adminWorkActionsKeyboard(work.id));
  }
}

export async function handleDeleteWork(ctx: BotContext, workId: number) {
  const [work] = await db
    .select()
    .from(worksTable)
    .where(eq(worksTable.id, workId));

  if (!work) {
    if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("نمونه کار یافت نشد!");
    return;
  }

  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery();

  ctx.session = { deleteWorkId: workId };

  // Plain text for safety with user-provided title
  await ctx.reply(
    `آیا مطمئن هستید که می‌خواهید "${work.title}" را حذف کنید؟`,
    confirmDeleteKeyboard(workId),
  );
}

export async function handleConfirmDelete(ctx: BotContext, workId: number) {
  await db.delete(worksTable).where(eq(worksTable.id, workId));
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("✅ حذف شد!");
  ctx.session = {};
  await ctx.reply("✅ نمونه کار با موفقیت حذف شد.", adminMenuKeyboard());
}

export async function handleCancelDelete(ctx: BotContext) {
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("لغو شد");
  ctx.session = {};
  await ctx.reply("عملیات لغو شد.", adminMenuKeyboard());
}

export async function handleEditWork(ctx: BotContext, workId: number) {
  const [work] = await db
    .select()
    .from(worksTable)
    .where(eq(worksTable.id, workId));

  if (!work) {
    if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("نمونه کار یافت نشد!");
    return;
  }

  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery();

  ctx.session = { step: "edit_work_title", editWorkId: workId };
  await ctx.reply(
    `ویرایش: "${work.title}"\n\nعنوان جدید را وارد کنید:`,
    cancelKeyboard(),
  );
}

export async function handleSessionStep(ctx: BotContext): Promise<boolean> {
  const step = ctx.session?.step;
  const text = (ctx.message as any)?.text as string | undefined;
  const photo = (ctx.message as any)?.photo as any[] | undefined;

  if (!step) return false;

  // Cancel
  if (text === "❌ لغو") {
    ctx.session = {};
    await ctx.reply("عملیات لغو شد.", adminMenuKeyboard());
    return true;
  }

  // ─── Edit Work Title ─────────────────────────────────────────────
  if (step === "edit_work_title") {
    if (!text || text.trim() === "") {
      await ctx.reply("لطفاً یک عنوان وارد کنید:");
      return true;
    }
    const workId = ctx.session.editWorkId;
    if (!workId) {
      ctx.session = {};
      await ctx.reply("خطا! لطفاً دوباره تلاش کنید.", adminMenuKeyboard());
      return true;
    }
    await db.update(worksTable).set({ title: text.trim() }).where(eq(worksTable.id, workId));
    ctx.session = {};
    await ctx.reply(`✅ عنوان با موفقیت به "${text.trim()}" تغییر یافت.`, adminMenuKeyboard());
    return true;
  }

  // ─── Add Work Flow ───────────────────────────────────────────────
  if (step === "add_work_title") {
    if (!text || text.trim() === "") {
      await ctx.reply("لطفاً یک عنوان وارد کنید:");
      return true;
    }
    ctx.session.newWork = { title: text.trim() };
    ctx.session.step = "add_work_description";
    await ctx.reply(
      "توضیحات نمونه کار را وارد کنید (یا رد کنید):",
      skipKeyboard(),
    );
    return true;
  }

  if (step === "add_work_description") {
    if (text !== "⏭ رد کردن" && text) {
      ctx.session.newWork = { ...ctx.session.newWork, description: text };
    }
    ctx.session.step = "add_work_image";
    await ctx.reply(
      "تصویر نمونه کار را ارسال کنید (یا رد کنید):",
      skipKeyboard(),
    );
    return true;
  }

  if (step === "add_work_image") {
    if (photo && photo.length > 0) {
      const fileId = (photo[photo.length - 1] as any).file_id as string;
      ctx.session.newWork = { ...ctx.session.newWork, imageFileId: fileId };
    }
    ctx.session.step = "add_work_link";
    await ctx.reply(
      "لینک پروژه را وارد کنید (یا رد کنید):",
      skipKeyboard(),
    );
    return true;
  }

  if (step === "add_work_link") {
    if (text !== "⏭ رد کردن" && text) {
      ctx.session.newWork = { ...ctx.session.newWork, link: text.trim() };
    }
    ctx.session.step = "add_work_category";

    const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.name);

    if (categories.length === 0) {
      await saveWork(ctx);
      return true;
    }

    await ctx.reply("دسته‌بندی را انتخاب کنید:", categorySelectKeyboard(categories));
    return true;
  }

  // ─── Add Category Flow ─────────────────────────────────────────
  if (step === "add_cat_name") {
    if (!text || text.trim() === "") {
      await ctx.reply("لطفاً نامی وارد کنید:");
      return true;
    }
    ctx.session.newCategory = { name: text.trim() };
    ctx.session.step = "add_cat_emoji";
    await ctx.reply(
      "یک ایموجی برای دسته‌بندی وارد کنید (یا رد کنید — پیش‌فرض: 📁):",
      skipKeyboard(),
    );
    return true;
  }

  if (step === "add_cat_emoji") {
    let emoji = "📁";
    if (text && text !== "⏭ رد کردن" && text.trim() !== "") {
      emoji = text.trim();
    }
    const name = ctx.session.newCategory?.name ?? "";
    if (!name) {
      ctx.session = {};
      await ctx.reply("خطا! لطفاً دوباره تلاش کنید.", adminMenuKeyboard());
      return true;
    }
    await db.insert(categoriesTable).values({ name, emoji });
    ctx.session = {};
    await ctx.reply(`✅ دسته‌بندی "${emoji} ${name}" با موفقیت اضافه شد.`, adminMenuKeyboard());
    return true;
  }

  return false;
}

export async function handleSelectCategory(ctx: BotContext, categoryId: number) {
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery();
  ctx.session.newWork = {
    ...ctx.session.newWork,
    categoryId: categoryId === 0 ? undefined : categoryId,
  };
  await saveWork(ctx);
}

async function saveWork(ctx: BotContext) {
  const work = ctx.session.newWork;
  if (!work?.title) {
    await ctx.reply("خطا! اطلاعات ناقص است.", adminMenuKeyboard());
    ctx.session = {};
    return;
  }

  await db.insert(worksTable).values({
    title: work.title,
    description: work.description ?? "",
    imageFileId: work.imageFileId ?? null,
    link: work.link ?? null,
    categoryId: work.categoryId ?? null,
    sortOrder: 0,
  });

  ctx.session = {};
  logger.info({ title: work.title }, "New work added");
  // Safe escaping for MarkdownV2
  await ctx.reply(
    `✅ نمونه کار "*${escapeMarkdownV2(work.title)}*" با موفقیت اضافه شد! 🎉`,
    { parse_mode: "MarkdownV2", ...adminMenuKeyboard() },
  );
}
