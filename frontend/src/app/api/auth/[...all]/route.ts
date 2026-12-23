import { toNextJsHandler } from "better-auth/next-js";
import { handleAuth } from "@vigente/backend/server/auth";

export const { GET, POST } = toNextJsHandler(handleAuth);
