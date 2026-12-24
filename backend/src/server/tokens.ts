import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Código de um link secreto. O banco guarda só o resumo. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
