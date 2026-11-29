import { ZodError } from "zod";
import { errorMessage } from "./errors";
import { fieldErrors } from "./validators";

export function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

export function failureMessage(error: unknown): string {
  if (error instanceof ZodError) return fieldErrors(error);
  return errorMessage(error);
}
