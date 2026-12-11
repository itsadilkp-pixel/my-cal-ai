import { runs, tasks } from '@trigger.dev/sdk';
import { z } from 'zod';

import { generatePlan } from '@/lib/ai/plan-generation';
import { chargeAttempts, MAX_ATTEMPTS, planLimits, takeIpGrant, takeSessionGrant } from '@/lib/ai/plan-limits';
import type { Plan, PlanInput } from '@/lib/plan';
import { planInputSchema } from '@/lib/plan';
import { previewKey, signPreview } from '@/lib/plan-preview';
import type { generatePlanTask } from '@/trigger/generate-plan';

// Pre-sign-in, per the approved plan API boundary: validate first, count the paid
// work, then wait at most ten seconds for the worker before answering with the
// deterministic preview. A late result can never replace an answer already sent,
// because the wait is what ends, not the run.

const DEADLINE_MS = 10_000;
const RUN_TTL = '1h';

const requestSchema = z.object({
  session: z.string().min(8).max(256), // anonymous onboarding-session token
  input: planInputSchema,
});

type Answer = { plan: Plan; source: 'ai' | 'formula'; outcome?: string };

function invalid(message: string) {
  return Response.json({ error: message }, { status: 400 });
}

function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

const COMPLETE = new Set(['COMPLETED']);
const FINISHED = new Set(['COMPLETED', 'CANCELED', 'FAILED', 'CRASHED', 'SYSTEM_FAILURE', 'EXPIRED', 'TIMED_OUT']);

// Poll with the secret key: no public access token is minted, and a run that is
// still executing when the deadline passes is simply not waited for.
async function waitForRun(runId: string, deadline: number): Promise<Answer | undefined> {
  while (Date.now() < deadline) {
    try {
      const run = await runs.retrieve<typeof generatePlanTask>(runId);
      if (COMPLETE.has(run.status)) return run.output;
      if (FINISHED.has(run.status)) return undefined;
    } catch {
      return undefined;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return undefined;
}

async function dispatchAndWait(input: PlanInput, key: string, deadline: number) {
  const granted = await chargeAttempts(MAX_ATTEMPTS, planLimits());
  if (granted === 0) return undefined;

  const handle = await tasks.trigger<typeof generatePlanTask>(
    'generate-plan',
    { input },
    { idempotencyKey: key, idempotencyKeyTTL: RUN_TTL, ttl: RUN_TTL },
  );

  return waitForRun(handle.id, deadline);
}

// Fallbacks inside this process. The second tier runs only when the first spent no
// attempt, so a provider outage costs the operator two calls, never four.
async function inProcess(input: PlanInput, attempts: number, outcome: string): Promise<Answer> {
  if (attempts > 0) {
    const { plan, source, outcome: failed } = await generatePlan(input, attempts);
    return { plan, source, outcome: failed ?? outcome };
  }
  const { plan } = await generatePlan(input, 0);
  return { plan, source: 'formula', outcome };
}

export async function POST(request: Request) {
  const deadline = Date.now() + DEADLINE_MS;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalid('Send a JSON body.');
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid input.', issues: parsed.error.issues }, { status: 400 });
  }
  const { session, input } = parsed.data;

  const limits = planLimits();
  const [sessionGrant, ipGrant] = await Promise.all([
    takeSessionGrant(session, limits),
    takeIpGrant(clientIp(request), limits),
  ]);

  let answer: Answer;
  if (!sessionGrant.granted || !ipGrant.granted) {
    answer = await inProcess(input, 0, 'rate_limited');
  } else if (!process.env.TRIGGER_SECRET_KEY) {
    answer = await inProcess(input, MAX_ATTEMPTS, 'dispatch_failure');
  } else {
    try {
      answer = (await dispatchAndWait(input, previewKey(input), deadline))
        ?? await inProcess(input, 0, Date.now() >= deadline ? 'api_timeout' : 'run_incomplete');
    } catch {
      answer = await inProcess(input, MAX_ATTEMPTS, 'dispatch_failure');
    }
  }

  return Response.json({ ...answer, ...signPreview(input, answer.plan, answer.source) });
}