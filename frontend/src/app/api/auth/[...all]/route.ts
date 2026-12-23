import { toNextJsHandler } from "better-auth/next-js";
import { handleAuth } from "@bancada/backend/server/auth";

export const { GET, POST } = toNextJsHandler(handleAuth);
