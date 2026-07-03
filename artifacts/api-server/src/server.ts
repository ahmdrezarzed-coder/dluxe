/**
 * Vercel serverless entry point.
 * Uses webhook mode (no long-polling) and DB-backed sessions.
 * The bot token is part of the webhook URL path for security.
 */
import app from "./app.js";
import { createBot } from "./bot/index.js";
import { createDbSessionMiddleware } from "./bot/db-session.js";
import { logger } from "./lib/logger.js";

const token = process.env["TELEGRAM_BOT_TOKEN"];

if (token) {
  try {
    const bot = createBot(createDbSessionMiddleware());

    // Telegram sends POST updates to this URL
    app.post(`/webhook/${token}`, async (req, res) => {
      res.sendStatus(200); // Respond immediately so Telegram doesn't retry
      try {
        await bot.handleUpdate(req.body);
      } catch (err) {
        logger.error({ err }, "Error handling webhook update");
      }
    });

    logger.info("Bot configured in webhook mode");
  } catch (err) {
    logger.error({ err }, "Failed to configure bot in webhook mode");
  }
} else {
  logger.warn("TELEGRAM_BOT_TOKEN not set — bot not started");
}

export default app;
