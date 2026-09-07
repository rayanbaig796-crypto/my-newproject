import "server-only";
import { NextResponse } from "next/server";
import type { ZodTypeAny, z } from "zod";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** Uniform, non-leaking error responses. */
export function apiError(status: number, code: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: code, ...extra }, { status });
}

export async function parseBody<S extends ZodTypeAny>(
  req: Request,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, response: apiError(400, "invalid_json") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError(422, "invalid_request", {
        issues: parsed.error.issues.slice(0, 5).map((i) => ({ path: i.path.join("."), message: i.message })),
      }),
    };
  }
  return { ok: true, data: parsed.data };
}

export function guard(req: Request, scope: string, limit: number, windowMs: number) {
  const result = rateLimit(clientKey(req, scope), limit, windowMs);
  if (!result.ok) {
    return apiError(429, "rate_limited", { retryAfterSeconds: result.retryAfterSeconds });
  }
  return null;
}
