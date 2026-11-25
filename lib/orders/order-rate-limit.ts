import type { Prisma, PrismaClient } from "@prisma/client";
import {
  ORDER_RATE_LIMIT_MAX,
  ORDER_RATE_LIMIT_WINDOW_MS,
  evaluateRateLimitCount,
  getRateLimitWindowStart,
  getRetryAfterSeconds,
  hashRateLimitKey,
  shouldBypassRateLimit,
} from "../security/rate-limit.ts";

export type OrderRateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds?: number;
};

type Db = PrismaClient | Prisma.TransactionClient;

function lockKeyFromHash(keyHash: string): number {
  let hash = 2166136261;
  for (let i = 0; i < keyHash.length; i += 1) {
    hash ^= keyHash.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash | 0;
}

export async function consumeOrderRateLimit(
  db: PrismaClient,
  params: {
    ip: string | null;
    now?: Date;
    secret: string;
    max?: number;
    windowMs?: number;
    nodeEnv?: string;
  },
): Promise<OrderRateLimitResult> {
  const now = params.now ?? new Date();
  const max = params.max ?? ORDER_RATE_LIMIT_MAX;
  const windowMs = params.windowMs ?? ORDER_RATE_LIMIT_WINDOW_MS;
  const nodeEnv = params.nodeEnv ?? process.env.NODE_ENV;

  if (shouldBypassRateLimit(params.ip, nodeEnv)) {
    return { allowed: true, remaining: max };
  }

  const rawKey = params.ip ?? "unknown";
  const keyHash = hashRateLimitKey(rawKey, params.secret);
  if (!keyHash) {
    return { allowed: false, remaining: 0, retryAfterSeconds: 60 };
  }

  const windowStart = getRateLimitWindowStart(now, windowMs);

  return db.$transaction(async (tx: Db) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKeyFromHash(keyHash)})`;

    const count = await tx.orderRateLimitHit.count({
      where: { keyHash, createdAt: { gte: windowStart } },
    });

    const decision = evaluateRateLimitCount(count, max);
    if (!decision.allowed) {
      const oldest = await tx.orderRateLimitHit.findFirst({
        where: { keyHash, createdAt: { gte: windowStart } },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: getRetryAfterSeconds(now, oldest?.createdAt ?? null, windowMs),
      };
    }

    await tx.orderRateLimitHit.create({ data: { keyHash, createdAt: now } });
    return { allowed: true, remaining: Math.max(0, max - count - 1) };
  });
}

export async function clearOrderRateLimitHits(db: PrismaClient, keyHash: string): Promise<void> {
  await db.orderRateLimitHit.deleteMany({ where: { keyHash } });
}
