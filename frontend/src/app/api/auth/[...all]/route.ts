import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@bancada/backend/server/auth";

export const { GET, POST } = toNextJsHandler(auth);
