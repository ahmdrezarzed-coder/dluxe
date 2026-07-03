import { db, vendorsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { BotContext } from "../context.js";
import {
  adminMenuKeyboard,
  adminVendorActionsKeyboard,
  confirmDeleteVendorKeyboard,
  vendorCategorySelectKeyboard,
  cancelKeyboard,
  skipKeyboard,
} from "../keyboards.js";
import { logger } from "../../lib/logger.js";

export async function handleAddVendor(ctx: BotContext) {
  ctx.session = { step: "add_vendor_category", newVendor: {} };
  await ctx.reply(
    "🏪 افزودن فروشنده جدید\n\nلطفاً دسته‌بندی فروشنده را انتخاب کنید:",
    vendorCategorySelectKeyboard(),
  );
}

export async function handleSelectVendorCategory(ctx: BotContext, category: string) {
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery();
  ctx.session.newVendor = { category };
  ctx.session.step = "add_vendor_name";
  await ctx.reply("نام فروشنده را وارد کنید:", cancelKeyboard());
}

export async function handleAdminVendors(ctx: BotContext) {
  const vendors = await db
    .select()
    .from(vendorsTable)
    .orderBy(vendorsTable.category, vendorsTable.sortOrder, vendorsTable.createdAt);

  if (vendors.length === 0) {
    await ctx.reply("هنوز هیچ فروشنده‌ای اضافه نشده است.", adminMenuKeyboard());
    return;
  }

  await ctx.reply(`📋 لیست فروشندگان (${vendors.length} مورد):`);

  for (const vendor of vendors) {
    const text = `${vendor.category}\n📌 ${vendor.name}\n📍 ${vendor.address || "—"}`;
    await ctx.reply(text, adminVendorActionsKeyboard(vendor.id));
  }
}

export async function handleDeleteVendor(ctx: BotContext, vendorId: number) {
  const [vendor] = await db.select().from(vendorsTable).where(eq(vendorsTable.id, vendorId));
  if (!vendor) { if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("یافت نشد!"); return; }
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery();
  ctx.session = { deleteVendorId: vendorId };
  await ctx.reply(
    `آیا مطمئن هستید که می‌خواهید "${vendor.name}" را حذف کنید؟`,
    confirmDeleteVendorKeyboard(vendorId),
  );
}

export async function handleConfirmDeleteVendor(ctx: BotContext, vendorId: number) {
  await db.delete(vendorsTable).where(eq(vendorsTable.id, vendorId));
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("✅ حذف شد!");
  ctx.session = {};
  await ctx.reply("✅ فروشنده با موفقیت حذف شد.", adminMenuKeyboard());
}

export async function handleCancelDeleteVendor(ctx: BotContext) {
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("لغو شد");
  ctx.session = {};
  await ctx.reply("عملیات لغو شد.", adminMenuKeyboard());
}

export async function handleEditVendorName(ctx: BotContext, vendorId: number) {
  const [vendor] = await db.select().from(vendorsTable).where(eq(vendorsTable.id, vendorId));
  if (!vendor) { if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery("یافت نشد!"); return; }
  if ("answerCbQuery" in ctx) await (ctx as any).answerCbQuery();
  ctx.session = { step: "edit_vendor_name", editVendorId: vendorId };
  await ctx.reply(`ویرایش: "${vendor.name}"\n\nنام جدید را وارد کنید:`, cancelKeyboard());
}

export async function handleVendorSessionStep(ctx: BotContext): Promise<boolean> {
  const step = ctx.session?.step;
  if (!step?.startsWith("add_vendor") && !step?.startsWith("edit_vendor")) return false;

  const text = (ctx.message as any)?.text as string | undefined;
  const photo = (ctx.message as any)?.photo as any[] | undefined;

  if (text === "❌ لغو") {
    ctx.session = {};
    await ctx.reply("عملیات لغو شد.", adminMenuKeyboard());
    return true;
  }

  // ─── Edit vendor name ─────────────────────────────────────────────
  if (step === "edit_vendor_name") {
    if (!text?.trim()) { await ctx.reply("لطفاً نامی وارد کنید:"); return true; }
    await db.update(vendorsTable).set({ name: text.trim() }).where(eq(vendorsTable.id, ctx.session.editVendorId!));
    ctx.session = {};
    await ctx.reply(`✅ نام فروشنده به "${text.trim()}" تغییر یافت.`, adminMenuKeyboard());
    return true;
  }

  // ─── Add vendor flow ──────────────────────────────────────────────
  if (step === "add_vendor_name") {
    if (!text?.trim()) { await ctx.reply("لطفاً نامی وارد کنید:"); return true; }
    ctx.session.newVendor = { ...ctx.session.newVendor, name: text.trim() };
    ctx.session.step = "add_vendor_address";
    await ctx.reply("آدرس فروشنده را وارد کنید (یا رد کنید):", skipKeyboard());
    return true;
  }

  if (step === "add_vendor_address") {
    if (text !== "⏭ رد کردن" && text) {
      ctx.session.newVendor = { ...ctx.session.newVendor, address: text };
    }
    ctx.session.step = "add_vendor_image";
    await ctx.reply("تصویر فروشنده را ارسال کنید (یا رد کنید):", skipKeyboard());
    return true;
  }

  if (step === "add_vendor_image") {
    if (photo && photo.length > 0) {
      const fileId = (photo[photo.length - 1] as any).file_id as string;
      ctx.session.newVendor = { ...ctx.session.newVendor, imageFileId: fileId };
    }
    ctx.session.step = "add_vendor_website";
    await ctx.reply("آدرس سایت فروشنده را وارد کنید (یا رد کنید):", skipKeyboard());
    return true;
  }

  if (step === "add_vendor_website") {
    if (text !== "⏭ رد کردن" && text) {
      ctx.session.newVendor = { ...ctx.session.newVendor, website: text.trim() };
    }
    await saveVendor(ctx);
    return true;
  }

  return false;
}

async function saveVendor(ctx: BotContext) {
  const v = ctx.session.newVendor;
  if (!v?.name || !v?.category) {
    await ctx.reply("خطا! اطلاعات ناقص است.", adminMenuKeyboard());
    ctx.session = {};
    return;
  }
  await db.insert(vendorsTable).values({
    name: v.name,
    category: v.category,
    address: v.address ?? "",
    imageFileId: v.imageFileId ?? null,
    website: v.website ?? null,
    sortOrder: 0,
  });
  ctx.session = {};
  logger.info({ name: v.name }, "New vendor added");
  await ctx.reply(`✅ فروشنده "${v.name}" با موفقیت اضافه شد! 🎉`, adminMenuKeyboard());
}
