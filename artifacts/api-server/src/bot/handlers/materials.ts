import { Markup } from "telegraf";
import { db, vendorsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { BotContext } from "../context.js";
import { materialsKeyboard } from "../keyboards.js";

export async function handleMaterials(ctx: BotContext) {
  await ctx.reply(
    "🏪 *مصالح فروشان برتر*\n\nلطفاً دسته‌بندی مورد نظر را انتخاب کنید:",
    { parse_mode: "Markdown", ...materialsKeyboard() },
  );
}

export async function handleMaterialCategory(ctx: BotContext, category: string): Promise<boolean> {
  const vendors = await db
    .select()
    .from(vendorsTable)
    .where(eq(vendorsTable.category, category))
    .orderBy(vendorsTable.sortOrder, vendorsTable.createdAt);

  if (vendors.length === 0) {
    await ctx.reply(
      `${category}\n\nهنوز فروشنده‌ای در این دسته‌بندی ثبت نشده است.\n\nبرای اطلاعات بیشتر با ما تماس بگیرید:\n☎️ 09120592962`,
      materialsKeyboard(),
    );
    return true;
  }

  await ctx.reply(
    `${category} — ${vendors.length} فروشنده`,
    materialsKeyboard(),
  );

  for (const vendor of vendors) {
    const lines: string[] = [`🏪 *${vendor.name}*`];
    if (vendor.address) lines.push(`📍 ${vendor.address}`);

    const caption = lines.join("\n");
    const keyboard = vendor.website
      ? Markup.inlineKeyboard([[Markup.button.url("🌐 مشاهده سایت", vendor.website)]])
      : undefined;

    if (vendor.imageFileId) {
      await ctx.replyWithPhoto(vendor.imageFileId, {
        caption,
        parse_mode: "Markdown",
        ...(keyboard ? { reply_markup: keyboard.reply_markup } : {}),
      });
    } else {
      await ctx.reply(caption, {
        parse_mode: "Markdown",
        ...(keyboard ? { reply_markup: keyboard.reply_markup } : {}),
      });
    }
  }

  return true;
}
