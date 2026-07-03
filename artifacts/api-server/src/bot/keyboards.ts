import { Markup } from "telegraf";
import type { Category, Work } from "@workspace/db";

// ─── Main Menus ──────────────────────────────────────────────────────────────

export function mainMenuKeyboard() {
  return Markup.keyboard([
    ["📱 ارتباط با ما", "ℹ️ درباره ما"],
    ["🔑 تماس مستقیم"],
    ["🗂️ نمونه کارها", "🏗️ خدمات مهندسی"],
    ["🏪 مصالح فروشان برتر"],
  ]).resize();
}

export function adminMenuKeyboard() {
  return Markup.keyboard([
    ["📱 ارتباط با ما", "ℹ️ درباره ما"],
    ["🔑 تماس مستقیم"],
    ["🗂️ نمونه کارها", "🏗️ خدمات مهندسی"],
    ["🏪 مصالح فروشان برتر"],
    ["➕ افزودن نمونه کار", "🗂 مدیریت نمونه کارها"],
    ["📁 مدیریت دسته‌بندی‌ها", "❌ لغو"],
  ]).resize();
}

// ─── Submenus ─────────────────────────────────────────────────────────────────

export function servicesKeyboard() {
  return Markup.keyboard([
    ["🧮 محاسبه خدمات مهندسی"],
    ["📋 تعرفه خدمات مهندسی"],
    ["↩️ منوی اصلی"],
  ]).resize();
}

export function materialsKeyboard() {
  return Markup.keyboard([
    ["🛋️ دکوراسیون داخلی"],
    ["🚪 درب و پنجره"],
    ["🧱 مصالح ساختمانی"],
    ["🔧 آهن آلات"],
    ["🔩 تأسیسات ساختمانی"],
    ["↩️ منوی اصلی"],
  ]).resize();
}

// ─── Portfolio / Category Keyboards ──────────────────────────────────────────

/** Reply keyboard for portfolio category navigation (matches reference bot) */
export function portfolioKeyboard(categories: Category[]) {
  const buttons = categories.map((cat) => `${cat.emoji} ${cat.name}`);
  const rows: string[][] = [];
  for (let i = 0; i < buttons.length; i += 2) {
    rows.push(buttons.slice(i, i + 2));
  }
  rows.push(["↩️ منوی اصلی"]);
  return Markup.keyboard(rows).resize();
}

/** Legacy inline keyboard – still used for admin category selection when adding a work */
export function categoriesInlineKeyboard(categories: Category[]) {
  if (categories.length === 0) {
    return Markup.inlineKeyboard([
      [Markup.button.callback("هنوز دسته‌بندی‌ای نیست", "noop")],
    ]);
  }
  const buttons = categories.map((cat) =>
    Markup.button.callback(`${cat.emoji} ${cat.name}`, `cat_${cat.id}`),
  );
  const rows: ReturnType<typeof Markup.button.callback>[][] = [];
  for (let i = 0; i < buttons.length; i += 2) {
    rows.push(buttons.slice(i, i + 2));
  }
  return Markup.inlineKeyboard(rows);
}

export function workActionKeyboard(work: Work) {
  const buttons: ReturnType<typeof Markup.button.url>[] = [];
  if (work.link) {
    buttons.push(Markup.button.url("🔗 مشاهده پروژه", work.link));
  }
  return buttons.length > 0 ? Markup.inlineKeyboard([buttons]) : null;
}

export function adminWorkActionsKeyboard(workId: number) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("✏️ ویرایش عنوان", `edit_${workId}`),
      Markup.button.callback("🗑 حذف", `delete_${workId}`),
    ],
  ]);
}

export function confirmDeleteKeyboard(workId: number) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("✅ بله، حذف شود", `confirm_delete_${workId}`),
      Markup.button.callback("❌ خیر، برگشت", "cancel_delete"),
    ],
  ]);
}

export function categorySelectKeyboard(categories: Category[]) {
  const buttons = categories.map((cat) =>
    Markup.button.callback(`${cat.emoji} ${cat.name}`, `select_cat_${cat.id}`),
  );
  const rows: ReturnType<typeof Markup.button.callback>[][] = [];
  for (let i = 0; i < buttons.length; i += 2) {
    rows.push(buttons.slice(i, i + 2));
  }
  rows.push([Markup.button.callback("بدون دسته‌بندی", "select_cat_0")]);
  return Markup.inlineKeyboard(rows);
}

export function skipKeyboard() {
  return Markup.keyboard([["⏭ رد کردن"], ["❌ لغو"]]).resize();
}

export function cancelKeyboard() {
  return Markup.keyboard([["❌ لغو"]]).resize();
}
