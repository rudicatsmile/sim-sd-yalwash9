import { prisma } from "@/lib/db/prisma";

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_DURATION_MINUTES = 15;

export function buildLoginIdentifier(username: string, ip: string): string {
  return `${username.trim().toLowerCase()}::${ip}`;
}

export async function checkLoginRateLimit(identifier: string): Promise<{
  allowed: boolean;
  retryAfterSeconds?: number;
}> {
  const record = await prisma.loginAttempt.findUnique({
    where: { identifier },
  });

  if (!record || !record.lockedUntil) {
    return { allowed: true };
  }

  const now = new Date();
  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil.getTime() - now.getTime()) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  await prisma.loginAttempt.update({
    where: { identifier },
    data: { attempts: 0, lockedUntil: null },
  });
  return { allowed: true };
}

export async function recordFailedLoginAttempt(identifier: string): Promise<{
  locked: boolean;
  remainingAttempts: number;
}> {
  const existing = await prisma.loginAttempt.findUnique({
    where: { identifier },
  });

  const nextAttempts = (existing?.attempts ?? 0) + 1;
  const shouldLock = nextAttempts >= MAX_LOGIN_ATTEMPTS;
  const lockedUntil = shouldLock
    ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000)
    : null;

  await prisma.loginAttempt.upsert({
    where: { identifier },
    create: {
      identifier,
      attempts: nextAttempts,
      lockedUntil,
    },
    update: {
      attempts: nextAttempts,
      lockedUntil,
    },
  });

  return {
    locked: shouldLock,
    remainingAttempts: Math.max(0, MAX_LOGIN_ATTEMPTS - nextAttempts),
  };
}

export async function clearLoginAttempts(identifier: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({
    where: { identifier },
  });
}
