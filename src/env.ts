interface ZodLikeIssue {
  path: (string | number)[];
  message: string;
}

interface ZodLikeResult<T> {
  success: boolean;
  data?: T;
  error?: { issues: ZodLikeIssue[] };
}

interface ZodLikeSchema<T> {
  safeParse(data: unknown): ZodLikeResult<T>;
}

/**
 * Validate `process.env` against a Zod schema.
 * Returns the parsed config on success; throws a formatted error on failure.
 */
export function validateEnv<T>(schema: ZodLikeSchema<T>): T {
  const result = schema.safeParse(process.env);
  if (result.success) return result.data!;

  const formatted = result.error!.issues
    .map((i) => `  ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(`Environment validation failed:\n${formatted}`);
}
