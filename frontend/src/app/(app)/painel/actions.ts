"use server";

import { cookies } from "next/headers";
import { requireActor } from "@/lib/session";
import { FIRST_STEPS_COOKIE } from "@/lib/flash";

export async function hideFirstStepsAction() {
  await requireActor();
  (await cookies()).set(FIRST_STEPS_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 365 * 24 * 60 * 60 });
}
