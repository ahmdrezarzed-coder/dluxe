import { Markup } from "telegraf";
import type { BotContext } from "../context.js";

export async function handleContact(ctx: BotContext) {
  const text =
    `📱 *ارتباط با استودیو معماری دیلاکس*\n` +
    `─────────────────────\n\n` +
    `☎️ تلفن تماس: 09120592962\n` +
    `📧 ایمیل: Info@dluxe\\-studio\\.ir\n` +
    `📍 آدرس: کرج، بلوار شهید بهشتی، میانجاده\n\n` +
    `🕐 *ساعات پاسخگویی:*\n` +
    `شنبه تا پنجشنبه \\| ۹ صبح تا ۸ شب\n` +
    `جمعه‌ها \\| ۱۰ صبح تا ۴ عصر\n\n` +
    `🌐 ما را در شبکه‌های اجتماعی دنبال کنید:`;

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.url("🤖 ربات بله", "https://ble.ir/dluxe"),
      Markup.button.url("📢 کانال تلگرام", "https://t.me/Dluxe_studio"),
    ],
    [
      Markup.button.url("📺 کانال روبیکا", "https://rubika.ir/page/studio_dluxe"),
      Markup.button.url("📱 کانال بله", "https://ble.ir/dluxe"),
    ],
    [
      Markup.button.url("🎨 صفحه روبیکا", "https://rubika.ir/studio_dluxe"),
    ],
    [
      Markup.button.url("🌐 وبسایت رسمی", "https://dluxe-studio.ir/"),
    ],
  ]);

  await ctx.reply(text, { parse_mode: "MarkdownV2", ...keyboard });
}
