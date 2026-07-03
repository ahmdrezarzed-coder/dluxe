import type { BotContext } from "../context.js";
import { isAdmin } from "../helpers.js";
import { mainMenuKeyboard, adminMenuKeyboard } from "../keyboards.js";

export async function handleStart(ctx: BotContext) {
  const name = ctx.from?.first_name ?? "کاربر عزیز";
  const admin = isAdmin(ctx);

  const welcomeText = admin
    ? `سلام ${name} عزیز! 👋\n\nخوش اومدی به پنل مدیریت.\n\nاز منوی زیر می‌تونی ربات رو مدیریت کنی 👇`
    : `🏢 به استودیو معماری دیلاکس خوش آمدید\n\n` +
      `✨ طراحی، نظارت و اجرای پروژه‌های معماری\n` +
      `🖥️ محاسبه آنلاین خدمات مهندسی\n` +
      `🏪 معرفی برترین فروشندگان مصالح\n\n` +
      `برای شروع از دکمه‌های زیر استفاده کنید:`;

  await ctx.reply(welcomeText, admin ? adminMenuKeyboard() : mainMenuKeyboard());
}
