import type { BotContext } from "./context.js";
import type { Work, Category } from "@workspace/db";

/**
 * Admin auth: checks immutable numeric Telegram user ID first (preferred),
 * falls back to username if ADMIN_ID is not set yet.
 * Run /myid in the bot to discover your numeric ID, then set ADMIN_ID env var.
 */
export function isAdmin(ctx: BotContext): boolean {
  const adminId = process.env["ADMIN_ID"];
  const adminUsername = process.env["ADMIN_USERNAME"] ?? "";

  if (adminId && ctx.from?.id !== undefined) {
    return ctx.from.id === Number(adminId);
  }
  return ctx.from?.username === adminUsername;
}

export function formatWork(work: Work, category?: Category | null): string {
  let text = `*${escapeMarkdownV2(work.title)}*\n`;
  if (category) {
    text += `${category.emoji} _${escapeMarkdownV2(category.name)}_\n`;
  }
  text += `\n`;
  if (work.description) {
    text += `${escapeMarkdownV2(work.description)}\n`;
  }
  return text;
}

/** Escape all MarkdownV2 special chars */
export function escapeMarkdownV2(text: string): string {
  return text.replace(/[_*[\]()~`>#+=|{}.!\\-]/g, "\\$&");
}

/** Safe plain text for Telegram (no parse mode needed) */
export function plainText(text: string): string {
  return text;
}
