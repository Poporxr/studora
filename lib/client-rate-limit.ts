"use client";

type ClientRateLimitOptions = {
  dedupe?: boolean;
  key: string;
  limit?: number;
  minIntervalMs?: number;
  windowMs?: number;
};

const requestWindows = new Map<string, number[]>();
const lastRequestAt = new Map<string, number>();
const inflightRequests = new Map<string, Promise<Response>>();

function rateLimitResponse(message: string, retryAfterSeconds: number) {
  return new Response(JSON.stringify({ error: message }), {
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(Math.max(1, retryAfterSeconds)),
    },
    status: 429,
  });
}

function checkClientRateLimit({
  key,
  limit = 6,
  minIntervalMs = 400,
  windowMs = 10_000,
}: ClientRateLimitOptions) {
  const now = Date.now();
  const previousAt = lastRequestAt.get(key) ?? 0;
  const waitMs = minIntervalMs - (now - previousAt);

  if (waitMs > 0) {
    return Math.ceil(waitMs / 1000);
  }

  const activeWindow = (requestWindows.get(key) ?? []).filter(
    (timestamp) => now - timestamp < windowMs,
  );

  if (activeWindow.length >= limit) {
    const oldest = activeWindow[0] ?? now;
    return Math.ceil((windowMs - (now - oldest)) / 1000);
  }

  activeWindow.push(now);
  requestWindows.set(key, activeWindow);
  lastRequestAt.set(key, now);

  return 0;
}

export function clientRateLimitedFetch(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  options: ClientRateLimitOptions,
) {
  const retryAfterSeconds = checkClientRateLimit(options);

  if (retryAfterSeconds > 0) {
    return Promise.resolve(
      rateLimitResponse("Please wait a moment before trying again.", retryAfterSeconds),
    );
  }

  if (options.dedupe) {
    const existing = inflightRequests.get(options.key);

    if (existing) {
      return existing.then((response) => response.clone());
    }
  }

  if (options.dedupe) {
    const request = fetch(input, init);

    inflightRequests.set(options.key, request);
    const clearRequest = () => {
      if (inflightRequests.get(options.key) === request) {
        inflightRequests.delete(options.key);
      }
    };
    // finally() creates another rejecting promise on abort, even when the
    // caller catches the original request. Handle both outcomes here.
    void request.then(clearRequest, clearRequest);

    return request.then((response) => response.clone());
  }

  return fetch(input, init);
}

export function clampRateLimitedInput(value: string, maxLength: number) {
  return value.slice(0, maxLength);
}
