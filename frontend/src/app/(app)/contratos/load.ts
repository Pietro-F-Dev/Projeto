import "server-only";
import { AppError } from "@vigente/backend/domain/errors";
import type { Actor } from "@vigente/backend/domain/permissions";
import { getContract } from "@vigente/backend/server/contracts";
import { notFound } from "next/navigation";

export const loadContract = (actor: Actor, id: string) =>
  getContract(actor, id).catch((error) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
