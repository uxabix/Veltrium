export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "This record was updated by someone else. Reload the page and try again.") {
    super(message);
    this.name = "ConflictError";
  }
}

function errorText(error: unknown): string {
  if (typeof error === "string") return error;
  if (!error || typeof error !== "object") return "";
  const record = error as { message?: unknown; cause?: unknown };
  const own = typeof record.message === "string" ? record.message : "";
  return `${own}\n${errorText(record.cause)}`;
}

export function errorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) {
    const text = errorText(error);
    const line = text
      .split("\n")
      .map((item) => item.replace(/^ERROR:\s*/, "").trim())
      .find((item) => item.length > 0);
    const protectedRecord = text
      .split("\n")
      .map((item) => item.replace(/^ERROR:\s*/, "").trim())
      .find((item) => /cannot be changed|cannot be deleted|cannot be restored|require only|not an allowed option|does not match|Unknown attribute/i.test(item));
    if (protectedRecord) return protectedRecord;
    if (/duplicate key/i.test(text)) {
      return "A record with these identifying details already exists.";
    }
    if (/violates foreign key/i.test(text)) {
      return "This record is still referenced by other data, so it cannot be removed.";
    }
    if (/violates check constraint/i.test(text)) {
      return "The submitted values do not satisfy a database constraint.";
    }
    if (line && !line.startsWith("Failed query")) return line;
  }
  return "The operation could not be completed.";
}
