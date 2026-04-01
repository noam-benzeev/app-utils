export type HealthStatus = "ok" | "degraded" | "error";

export interface CheckResult {
  ok: boolean;
  degraded?: boolean;
  detail?: string;
}

export type HealthCheckFn = () => CheckResult | Promise<CheckResult>;

export interface HealthCheckResult {
  status: HealthStatus;
  timestamp: string;
  checks: Record<string, CheckResult>;
}

/**
 * Run all named health checks and aggregate into a single status.
 * Any check returning `ok: false` sets status to "error".
 * Any check returning `degraded: true` (with `ok: true`) sets status to "degraded".
 */
export async function runHealthChecks(
  checks: Record<string, HealthCheckFn>,
): Promise<HealthCheckResult> {
  let status: HealthStatus = "ok";
  const results: Record<string, CheckResult> = {};

  for (const [name, fn] of Object.entries(checks)) {
    try {
      const result = await fn();
      results[name] = result;
      if (!result.ok) {
        status = "error";
      } else if (result.degraded && status !== "error") {
        status = "degraded";
      }
    } catch (err) {
      results[name] = {
        ok: false,
        detail: err instanceof Error ? err.message : "unknown error",
      };
      status = "error";
    }
  }

  return { status, timestamp: new Date().toISOString(), checks: results };
}

export function healthStatusCode(status: HealthStatus): number {
  return status === "error" ? 503 : 200;
}
