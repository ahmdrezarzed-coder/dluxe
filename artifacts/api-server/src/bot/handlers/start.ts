import type { BotContext } from "../context.js";
import { isAdmin } from "../helpers.js";
import { mainMenuKeyboard, adminMenuKeyboard } from "../keyboards.js";

export async function handleStart(ctx: BotContext) {
  const name = ctx.from?.first_name ?? "کاربر عزیز";
  const admin = isAdmin(ctx);

  const welcomeText = admin
    ? `سلام ${name} عزیز! 👋\n\nخوش اومدی به پنل مدیریت نمونه کارها.\n\nاز منوی زیر می‌تونی نمونه کارها رو مدیریت کنی 👇`
    : `سلام ${name} عزیز! 👋\n\nبه ربات نمونه کارهای ما خوش اومدی.\n\nاز منوی زیر می‌تونی نمونه کارهای ما رو مشاهده کنی 👇`;

  await ctx.reply(welcomeText, admin ? adminMenuKeyboard() : mainMenuKeyboard());
}
