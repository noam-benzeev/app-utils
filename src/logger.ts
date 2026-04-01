import pino from "pino";

export interface CreateLoggerOptions {
  level?: string;
  name?: string;
}

/**
 * Create a pino logger with sensible defaults:
 * - Level from `LOG_LEVEL` env or "info"
 * - Pretty-printing in non-production
 */
export function createLogger(opts?: CreateLoggerOptions): pino.Logger {
  return pino({
    level: opts?.level ?? process.env.LOG_LEVEL ?? "info",
    ...(opts?.name && { name: opts.name }),
    ...(process.env.NODE_ENV !== "production" && {
      transport: {
        target: "pino-pretty",
        options: { colorize: true },
      },
    }),
  });
}
