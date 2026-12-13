// Fixed-window in-memory rate limiter. Fine for a single instance; swap the store for
// Redis/Upstash when running several instances behind a load balancer.
type Bucket = { count: number; resetAt: number };
const store = (globalThis as unknown as { _rl?: Map<string, Bucket> })._rl ?? new Map<string, Bucket>();
(globalThis as unknown as { _rl?: Map<string, Bucket> })._rl = store;

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  bucket.count += 1;
  if (store.size > 5000) {
    for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
  }
  const ok = bucket.count <= limit;
  return { ok, remaining: Math.max(0, limit - bucket.count), retryAfter: ok ? 0 : Math.ceil((bucket.resetAt - now) / 1000) };
}

export function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}

export function limitedResponse(retryAfter: number) {
  return Response.json(
    { error: "Too many requests. Please try again shortly." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
