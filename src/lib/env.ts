import { z } from "zod";

/**
 * Public (browser-safe) environment variables.
 *
 * Rules:
 * - Only `NEXT_PUBLIC_*` variables belong here; they are inlined at build time.
 * - Each variable must be referenced explicitly (`process.env.NEXT_PUBLIC_X`)
 *   so Next.js can inline it — never pass `process.env` wholesale on the client.
 * - Server-only secrets (e.g. `SUPABASE_SECRET_KEY`) get a separate,
 *   `server-only` guarded module when the Supabase integration lands.
 */
const optionalString = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .optional();

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: optionalString.pipe(z.url().optional()),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalString,
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/** Parse and validate a raw env record. Throws a readable error when invalid. */
export function parsePublicEnv(
  source: Record<string, string | undefined>,
): PublicEnv {
  const result = publicEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Invalid public environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
