import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Compose class names, resolving Tailwind conflicts (last one wins).
 * Standard shadcn/ui helper — use for every component that accepts `className`.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Exhaustiveness guard for discriminated unions / switch statements.
 * Produces a compile-time error when a new union member is not handled.
 */
export function assertNever(value: never, message?: string): never {
  throw new Error(message ?? `Unhandled value: ${JSON.stringify(value)}`);
}
