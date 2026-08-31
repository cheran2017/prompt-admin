type Bucket = { timestamps: number[] };

const windows = new Map<string, Bucket>();

function keyFor(request: Request, pathKey: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return `${ip}:${pathKey}`;
}

/**
 * Simple in-memory sliding window. Resets on process restart — fine for single-node admin.
 */
export function rateLimit(
  request: Request,
  pathKey: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const key = keyFor(request, pathKey);
  const bucket = windows.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);
  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    windows.set(key, bucket);
    return { ok: false, retryAfterSec };
  }
  bucket.timestamps.push(now);
  windows.set(key, bucket);
  return { ok: true };
}
