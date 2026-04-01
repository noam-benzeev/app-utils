export interface FetchRetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  /** Optional log function called on retries. */
  onRetry?: (attempt: number, delayMs: number, reason: string) => void;
}

/**
 * Fetch with automatic retries on 429 (rate-limit) and network errors.
 * Uses exponential backoff.
 */
export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  options?: FetchRetryOptions,
): Promise<Response> {
  const maxRetries = options?.maxRetries ?? 3;
  const baseDelayMs = options?.baseDelayMs ?? 1000;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, init);

      if (res.status === 429 && attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        options?.onRetry?.(attempt + 1, delay, "429 rate-limited");
        await sleep(delay);
        continue;
      }

      return res;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        options?.onRetry?.(attempt + 1, delay, lastError.message);
        await sleep(delay);
      }
    }
  }

  throw lastError ?? new Error("fetchWithRetry exhausted all retries");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
