# dluxestudio Portfolio Bot

ربات تلگرام نمونه کارهای dluxestudio — کاربران می‌توانند نمونه کارها را مرور کنند و ادمین می‌تواند آن‌ها را مدیریت کند.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — اجرای سرور API + ربات تلگرام (پورت 5000)
- `pnpm run typecheck` — بررسی کامل تایپ‌اسکریپت
- `pnpm run build` — ساخت همه پکیج‌ها
- `pnpm --filter @workspace/db run push` — اعمال تغییرات دیتابیس (فقط dev)
- متغیر محیطی ضروری: `DATABASE_URL` — رشته اتصال Postgres
- سکرت ضروری: `TELEGRAM_BOT_TOKEN` — توکن ربات از @BotFather

## Stack

- pnpm workspaces، Node.js 24، TypeScript 5.9
- API: Express 5
- Bot: Telegraf 4 (long-polling)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4)، drizzle-zod
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/bot/` — کد ربات تلگرام
- `artifacts/api-server/src/bot/handlers/` — handler های دستورات
- `lib/db/src/schema/portfolio.ts` — جداول `categories` و `works`

## Architecture decisions

- ربات داخل همان سرویس Express اجرا می‌شه (long-polling، نه webhook) — ساده‌تر برای single-instance deploy
- احراز هویت ادمین: اگر `ADMIN_ID` تنظیم شده باشه از ID عددی ثابت استفاده می‌کنه، در غیر این صورت username. بعد از اولین `/myid`، توصیه می‌شه `ADMIN_ID` تنظیم بشه.
- Session در حافظه (in-memory) ذخیره می‌شه — برای single-instance کافیه، با restart پاک می‌شه
- همه محتوای کاربر در پیام‌های MarkdownV2 escape می‌شه

## Bot Commands

### کاربران عادی:
- `/start` — شروع و منوی اصلی
- `/portfolio` — مشاهده نمونه کارها
- `/help` — راهنما
- `/myid` — دریافت ID عددی تلگرام

### ادمین (پس از تنظیم ADMIN_ID):
- `/addwork` — افزودن نمونه کار جدید (مرحله به مرحله)
- `/myworks` — لیست و مدیریت نمونه کارها
- `/addcat` — افزودن دسته‌بندی جدید

## User preferences

- نمونه کارها: ترکیبی (عکس، لینک، توضیحات)
- ادمین: @dluxestudio_ir
- زبان ربات: فارسی

## Gotchas

- بعد از اولین `/myid`، عدد را به عنوان `ADMIN_ID` در Replit Secrets تنظیم کنید
- `TELEGRAM_BOT_TOKEN` باید در Secrets تنظیم باشه
- تغییر `lib/db/src/schema/` نیاز به `pnpm --filter @workspace/db run push` دارد

## Pointers

- See the `pnpm-workspace` skill for workspace structure
