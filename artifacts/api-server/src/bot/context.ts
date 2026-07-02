import { Context, type NarrowedContext } from "telegraf";
import type { Update } from "telegraf/types";
import type { SessionData } from "./session.js";

export interface BotContext extends Context {
  session: SessionData;
}
