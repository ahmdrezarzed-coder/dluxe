import type { BotContext } from "../context.js";
import { mainMenuKeyboard, adminMenuKeyboard } from "../keyboards.js";
import { isAdmin } from "../helpers.js";

export async function handleDirectContact(ctx: BotContext) {
  ctx.session.awaitingDirectMessage = true;

  await ctx.reply(
    `🔑 *تماس مستقیم با ما*\n` +
    `─────────────────────\n\n` +
    `💬 برای ارتباط مستقیم با کارشناسان ما، لطفاً پیام خود را بنویسید و ارسال کنید.\n\n` +
    `📝 تیم پشتیبانی در اسرع وقت پاسخگوی شما خواهد بود.\n\n` +
    `🕐 *ساعات پاسخگویی:*\n` +
    `شنبه تا پنجشنبه | ۹ صبح تا ۸ شب\n` +
    `جمعه‌ها | ۱۰ صبح تا ۴ عصر\n\n` +
    `👇 لطفاً پیام خود را تایپ کرده و ارسال کنید:\n` +
    `(برای بازگشت دکمه «↩️ منوی اصلی» را بزنید)`,
    { parse_mode: "Markdown" },
  );
}

/**
 * Forwards the user's message to admin.
 * Returns true if the message was handled (forwarded or error shown),
 * false if not in awaiting mode.
 */
export async function forwardDirectMessage(ctx: BotContext): Promise<boolean> {
  if (!ctx.session.awaitingDirectMessage) return false;

  const adminId = process.env["ADMIN_ID"];
  if (!adminId) {
    await ctx.reply("⚠️ در حال حاضر امکان ارسال پیام وجود ندارد. لطفاً مستقیماً با ما تماس بگیرید.");
    ctx.session.awaitingDirectMessage = false;
    return true;
  }

  const from = ctx.from;
  const name = [from?.first_name, from?.last_name].filter(Boolean).join(" ") || "ناشناس";
  const username = from?.username ? `@${from.username}` : "بدون username";
  const userId = from?.id ?? "نامشخص";

  const header = `📨 پیام جدید از کاربر:\n\n👤 نام: ${name}\n🔗 یوزرنیم: ${username}\n🆔 آی‌دی: ${userId}\n\n💬 پیام:\n`;

  const msg = ctx.message;

  try {
    if (msg && "text" in msg && msg.text) {
      await ctx.telegram.sendMessage(Number(adminId), header + msg.text);
    } else if (msg && "photo" in msg && msg.photo) {
      const photo = msg.photo[msg.photo.length - 1];
      const caption = "caption" in msg && msg.caption ? msg.caption : "";
      await ctx.telegram.sendMessage(Number(adminId), header + (caption ? `[تصویر] ${caption}` : "[تصویر]"));
      if (photo) {
        await ctx.telegram.sendPhoto(Number(adminId), photo.file_id, {
          caption: `از: ${name} (${username})`,
        });
      }
    } else {
      await ctx.telegram.sendMessage(Number(adminId), header + "[پیام غیرمتنی]");
    }

    // Clear state only after successful send
    ctx.session.awaitingDirectMessage = false;

    const keyboard = isAdmin(ctx) ? adminMenuKeyboard() : mainMenuKeyboard();
    await ctx.reply(`✅ پیام شما با موفقیت ارسال شد!\n\nبه زودی با شما تماس خواهیم گرفت 🙏`, keyboard);
  } catch {
    // Keep awaitingDirectMessage = true so user can retry
    await ctx.reply("⚠️ خطا در ارسال پیام. لطفاً دوباره امتحان کنید یا با ۰۹۱۲۰۵۹۲۹۶۲ تماس بگیرید.");
  }

  return true;
}
