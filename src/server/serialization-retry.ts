import { Prisma } from "@/generated/prisma/client";

/**
 * Serializable transactions can be aborted by PostgreSQL when they race (SQLSTATE 40001) and must then be retried.
 * Prisma reports this as the known request error P2034, but with the pg driver adapter a failure raised at commit
 * or mid-statement can arrive as a DriverAdapterError whose `cause.originalCode` is "40001" instead. Both mean the
 * same thing, so retry loops must check for both.
 */
export function isSerializationFailure(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return error.code === "P2034";
  if (!(error instanceof Error)) return false;
  const cause: unknown = error.cause;
  return typeof cause === "object" && cause !== null && "originalCode" in cause && cause.originalCode === "40001";
}

/** A short randomized pause before a retry, so transactions that collided do not collide again in lockstep. */
export function waitBeforeRetry(retry: number): Promise<void> {
  const milliseconds = (retry + 1) * 15 + Math.random() * 25;
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
