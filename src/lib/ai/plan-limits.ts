import { createHash } from 'node:crypto';

// Approved paid-work limits from the plan API boundary: 3 AI previews per
// onboarding session per hour, 20 per IP per hour, and 100 paid model attempts
// per day across the app. The API enforces all three before dispatching work
// and again inside the `generate-plan` run, because a queued run can outlive
// the preview that granted it.

/** How many model attempts one preview may spend: the approved at-most-two. */
export const MAX_ATTEMPTS = 2;

export type PlanLimits = {
  sessionHourly: number;
  ipHourly: number;
  dailyAttempts: number;
};

function configured(name: string, raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer.`);
  return value;
}

// Static reads on purpose: Expo inlines server variables per property.
export function planLimits(): PlanLimits {
  return {
    sessionHourly: configured('PLAN_SESSION_HOURLY', process.env.PLAN_SESSION_HOURLY, 3),
    ipHourly: configured('PLAN_IP_HOURLY', process.env.PLAN_IP_HOURLY, 20),
    dailyAttempts: configured('PLAN_DAILY_ATTEMPTS', process.env.PLAN_DAILY_ATTEMPTS, 100),
  };
}

/** The counter backend. Shared when configured, in-memory for a single process otherwise. */
type Counter = {
  get(key: string): Promise<number | null>;
  incr(key: string): Promise<number>;
  incrby(key: string, value: number): Promise<number>;
};

type Counters = { granted: number; attempts: number };

const memory = new Map<string, Counters>();

function bucket(key: string, granularity: 'hour' | 'day', now = new Date()): string {
  return granularity === 'hour'
    ? `${key}:${now.toISOString().slice(0, 13)}`
    : `${key}:${now.toISOString().slice(0, 10)}`;
}

async function shared(): Promise<Counter | undefined> {
  // Imported lazily: the worker does not need it, and the API must not crash
  // when the optional package is absent.
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return undefined;
  const { Redis } = await import('@upstash/redis');
  return new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  }) as unknown as Counter;
}

async function read(key: string): Promise<number> {
  const store = await shared();
  const value = store ? await store.get(key) : memory.get(key)?.granted;
  return Number(value ?? 0);
}

async function grant(key: string): Promise<number> {
  const store = await shared();
  if (store) return store.incr(key);
  const counters = memory.get(key) ?? { granted: 0, attempts: 0 };
  counters.granted += 1;
  memory.set(key, counters);
  return counters.granted;
}

export type Grant = { granted: boolean; used: number; limit: number };

/**
 * Counts one AI preview against a limit and reports whether it may proceed.
 * Counted before dispatch, so a rejected request still consumes nothing.
 */
async function take(key: string, limit: number): Promise<Grant> {
  const used = await read(key);
  if (used >= limit) return { granted: false, used, limit };
  return { granted: await grant(key) <= limit, used: used + 1, limit };
}

export async function takeSessionGrant(token: string, limits = planLimits()): Promise<Grant> {
  return take(bucket(`plan:session:${createHash('sha256').update(token).digest('base64url')}`, 'hour'), limits.sessionHourly);
}

export async function takeIpGrant(ip: string, limits = planLimits()): Promise<Grant> {
  return take(bucket(`plan:ip:${ip}`, 'hour'), limits.ipHourly);
}

function attemptsBucket() {
  return bucket('plan:attempts', 'day');
}

export async function attemptsUsed(): Promise<number> {
  return read(attemptsBucket());
}

/** Charges model attempts and reports how many of `requested` the budget absorbs. */
export async function chargeAttempts(requested: number, limits = planLimits()): Promise<number> {
  const key = attemptsBucket();
  const store = await shared();
  if (!store) {
    const counters = memory.get(key) ?? { granted: 0, attempts: 0 };
    const allowed = Math.max(0, Math.min(requested, limits.dailyAttempts - counters.attempts));
    counters.attempts += allowed;
    memory.set(key, counters);
    return allowed;
  }
  const used = Number((await store.get(key)) ?? 0);
  const allowed = Math.max(0, Math.min(requested, limits.dailyAttempts - used));
  if (allowed > 0) await store.incrby(key, allowed);
  return allowed;
}