import { db, worksTable, categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { BotContext } from "../context.js";
import { isAdmin } from "../helpers.js";
import {
  portfolioKeyboard,
  workActionKeyboard,
  adminWorkActionsKeyboard,
  mainMenuKeyboard,
  adminMenuKeyboard,
} from "../keyboards.js";
import { formatWork } from "../helpers.js";

export async function handleViewPortfolio(ctx: BotContext) {
  const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.name);

  if (categories.length === 0) {
    await showAllWorks(ctx);
    return;
  }

  await ctx.reply(
    "🗂️ *دسته مورد نظر را انتخاب کنید:*",
    { parse_mode: "Markdown", ...portfolioKeyboard(categories) },
  );
}

export async function handleCategoryByName(ctx: BotContext, text: string): Promise<boolean> {
  const categories = await db.select().from(categoriesTable);
  const match = categories.find((c) => `${c.emoji} ${c.name}` === text);
  if (!match) return false;
  await handleCategoryWorks(ctx, match.id);
  return true;
}

export async function handleCategoryWorks(ctx: BotContext, categoryId: number) {
  const admin = isAdmin(ctx);

  const [category] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, categoryId));

  if (!category) return;

  const works = await db
    .select()
    .from(worksTable)
    .where(eq(worksTable.categoryId, categoryId))
    .orderBy(worksTable.sortOrder, worksTable.createdAt);

  if (works.length === 0) {
    await ctx.reply(
      `${category.emoji} *${category.name}*\n\nهنوز هیچ نمونه کاری در این دسته‌بندی وجود ندارد.`,
      { parse_mode: "Markdown" },
    );
    return;
  }

  await ctx.reply(
    `${category.emoji} *${category.name}* — ${works.length} نمونه کار`,
    { parse_mode: "Markdown" },
  );

  for (const work of works) {
    const caption = formatWork(work, category);
    const actionKeyboard = workActionKeyboard(work);
    const adminKeyboard = admin ? adminWorkActionsKeyboard(work.id) : null;
    const replyMarkup = adminKeyboard ?? actionKeyboard ?? undefined;

    if (work.imageFileId) {
      await ctx.replyWithPhoto(work.imageFileId, {
        caption,
        parse_mode: "MarkdownV2",
        ...(replyMarkup ? { reply_markup: replyMarkup.reply_markup } : {}),
      });
    } else {
      await ctx.reply(caption, {
        parse_mode: "MarkdownV2",
        ...(replyMarkup ? { reply_markup: replyMarkup.reply_markup } : {}),
      });
    }
  }
}

export async function showAllWorks(ctx: BotContext) {
  const admin = isAdmin(ctx);
  const works = await db
    .select()
    .from(worksTable)
    .orderBy(worksTable.sortOrder, worksTable.createdAt);

  if (works.length === 0) {
    await ctx.reply(
      "هنوز هیچ نمونه کاری اضافه نشده است.",
      admin ? adminMenuKeyboard() : mainMenuKeyboard(),
    );
    return;
  }

  await ctx.reply(`🗂️ *نمونه کارها* — ${works.length} پروژه`, {
    parse_mode: "Markdown",
  });

  for (const work of works) {
    let category = null;
    if (work.categoryId) {
      const [cat] = await db
        .select()
        .from(categoriesTable)
        .where(eq(categoriesTable.id, work.categoryId));
      category = cat ?? null;
    }

    const caption = formatWork(work, category);
    const actionKeyboard = workActionKeyboard(work);
    const adminKeyboard = admin ? adminWorkActionsKeyboard(work.id) : null;
    const replyMarkup = adminKeyboard ?? actionKeyboard ?? undefined;

    if (work.imageFileId) {
      await ctx.replyWithPhoto(work.imageFileId, {
        caption,
        parse_mode: "MarkdownV2",
        ...(replyMarkup ? { reply_markup: replyMarkup.reply_markup } : {}),
      });
    } else {
      await ctx.reply(caption, {
        parse_mode: "MarkdownV2",
        ...(replyMarkup ? { reply_markup: replyMarkup.reply_markup } : {}),
      });
    }
  }
}

export async function handleListCategories(ctx: BotContext) {
  const categories = await db
    .select()
    .from(categoriesTable)
    .orderBy(categoriesTable.name);

  if (categories.length === 0) {
    await ctx.reply("هنوز دسته‌بندی‌ای وجود ندارد.");
    return;
  }

  await ctx.reply(
    "🗂️ *دسته مورد نظر را انتخاب کنید:*",
    { parse_mode: "Markdown", ...portfolioKeyboard(categories) },
  );
}
