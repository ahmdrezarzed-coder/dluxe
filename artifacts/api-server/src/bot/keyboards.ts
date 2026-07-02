import { Markup } from "telegraf";
import type { Category, Work } from "@workspace/db";

export function mainMenuKeyboard() {
  return Markup.keyboard([
    ["🎨 مشاهده نمونه کارها", "📂 دسته‌بندی‌ها"],
    ["ℹ️ درباره ما", "📞 تماس با ما"],
  ]).resize();
}

export function adminMenuKeyboard() {
  return Markup.keyboard([
    ["🎨 مشاهده نمونه کارها", "📂 دسته‌بندی‌ها"],
    ["➕ افزودن نمونه کار", "🗂 مدیریت نمونه کارها"],
    ["📁 مدیریت دسته‌بندی‌ها", "❌ لغو"],
  ]).resize();
}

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
