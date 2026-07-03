import type { BotContext } from "../context.js";
import { materialsKeyboard, mainMenuKeyboard } from "../keyboards.js";

export async function handleMaterials(ctx: BotContext) {
  await ctx.reply(
    `🏪 *مصالح فروشان برتر*\n\nلطفاً دسته‌بندی مورد نظر را انتخاب کنید:`,
    { parse_mode: "Markdown", ...materialsKeyboard() },
  );
}

const categoryInfo: Record<string, string> = {
  "🛋️ دکوراسیون داخلی": `🛋️ *دکوراسیون داخلی*\n\nلیست معتبرترین فروشندگان دکوراسیون داخلی به زودی اضافه می‌شود.\n\nبرای معرفی فروشندگان برتر با ما تماس بگیرید:\n☎️ 09120592962`,
  "🚪 درب و پنجره": `🚪 *درب و پنجره*\n\nلیست معتبرترین فروشندگان درب و پنجره به زودی اضافه می‌شود.\n\nبرای معرفی فروشندگان برتر با ما تماس بگیرید:\n☎️ 09120592962`,
  "🧱 مصالح ساختمانی": `🧱 *مصالح ساختمانی*\n\nلیست معتبرترین فروشندگان مصالح ساختمانی به زودی اضافه می‌شود.\n\nبرای معرفی فروشندگان برتر با ما تماس بگیرید:\n☎️ 09120592962`,
  "🔧 آهن آلات": `🔧 *آهن آلات*\n\nلیست معتبرترین فروشندگان آهن آلات به زودی اضافه می‌شود.\n\nبرای معرفی فروشندگان برتر با ما تماس بگیرید:\n☎️ 09120592962`,
  "🔩 تأسیسات ساختمانی": `🔩 *تأسیسات ساختمانی*\n\nلیست معتبرترین فروشندگان تأسیسات ساختمانی به زودی اضافه می‌شود.\n\nبرای معرفی فروشندگان برتر با ما تماس بگیرید:\n☎️ 09120592962`,
};

export async function handleMaterialCategory(ctx: BotContext, category: string) {
  const info = categoryInfo[category];
  if (!info) return false;
  await ctx.reply(info, { parse_mode: "Markdown", ...materialsKeyboard() });
  return true;
}
