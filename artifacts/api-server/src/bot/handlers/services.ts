import type { BotContext } from "../context.js";
import { servicesKeyboard, mainMenuKeyboard } from "../keyboards.js";

export async function handleServices(ctx: BotContext) {
  await ctx.reply(
    `🏗️ *خدمات مهندسی*\n\nلطفاً گزینه مورد نظر را انتخاب کنید:`,
    { parse_mode: "Markdown", ...servicesKeyboard() },
  );
}

export async function handleServicesCalc(ctx: BotContext) {
  const text =
    `🧮 *محاسبه خدمات مهندسی*\n` +
    `─────────────────────\n\n` +
    `برای دریافت محاسبه دقیق هزینه خدمات مهندسی، لطفاً با کارشناسان ما تماس بگیرید:\n\n` +
    `☎️ تلفن: 09120592962\n\n` +
    `یا از بخش *تماس مستقیم* پیام خود را ارسال کنید.`;

  await ctx.reply(text, { parse_mode: "Markdown", ...servicesKeyboard() });
}

export async function handleServicesTariff(ctx: BotContext) {
  const text =
    `📋 *تعرفه خدمات مهندسی*\n` +
    `─────────────────────\n\n` +
    `🏠 طراحی نما:\n` +
    `• مدرن: از ۵۰۰,۰۰۰ تومان/متر\n` +
    `• کلاسیک/نئوکلاسیک: از ۶۰۰,۰۰۰ تومان/متر\n\n` +
    `🛋️ طراحی داخلی:\n` +
    `• مسکونی: از ۴۰۰,۰۰۰ تومان/متر\n` +
    `• اداری/تجاری: از ۵۰۰,۰۰۰ تومان/متر\n\n` +
    `🌳 طراحی محوطه:\n` +
    `• از ۳۰۰,۰۰۰ تومان/متر\n\n` +
    `📐 نظارت و اجرا:\n` +
    `• توافقی بر اساس حجم پروژه\n\n` +
    `_قیمت‌ها بر اساس توافق و حجم پروژه متغیر می‌باشد._`;

  await ctx.reply(text, { parse_mode: "Markdown", ...servicesKeyboard() });
}
