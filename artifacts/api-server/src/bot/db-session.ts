import { db, botSessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { BotContext } from "./context.js";
import type { SessionData } from "./session.js";

/**
 * Database-backed session middleware for Telegraf.
 * Used in webhook/serverless mode where in-memory sessions don't persist.
 */
export function createDbSessionMiddleware() {
  return async (ctx: BotContext, next: () => Promise<void>) => {
    const key = String(ctx.from?.id ?? "unknown");

    // Load session from DB
    const [row] = await db
      .select()
      .from(botSessionsTable)
      .where(eq(botSessionsTable.id, key));

    ctx.session = (row?.data as SessionData) ?? {};

    await next();

    // Save session back to DB (upsert)
    await db
      .insert(botSessionsTable)
      .values({ id: key, data: ctx.session as Record<string, unknown> })
      .onConflictDoUpdate({
        target: botSessionsTable.id,
        set: {
          data: ctx.session as Record<string, unknown>,
          updatedAt: new Date(),
        },
      });
  };
}
