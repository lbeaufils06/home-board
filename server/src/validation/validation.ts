import { AppError } from "../errors/AppError";

export function invalidRequest(message: string): never {
  throw new AppError(400, "INVALID_REQUEST", message);
}

export function readObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    invalidRequest("Le corps de la requête doit être un objet JSON");
  }

  return value as Record<string, unknown>;
}

export function readNonEmptyString(
  value: unknown,
  fieldName: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    invalidRequest(`Le champ "${fieldName}" doit être une chaîne non vide`);
  }

  return value.trim();
}

export function readNullableString(
  value: unknown,
  fieldName: string,
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return readNonEmptyString(value, fieldName);
}

export function readOptionalString(
  value: unknown,
  fieldName: string,
): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  return readNonEmptyString(value, fieldName);
}

export function readPosition(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    invalidRequest(
      'Le champ "position" doit être un entier positif ou nul',
    );
  }

  return value;
}

export function readBoolean(
  value: unknown,
  fieldName: string,
): boolean {
  if (typeof value !== "boolean") {
    invalidRequest(`Le champ "${fieldName}" doit être un booléen`);
  }

  return value;
}

export function readNumberInRange(
  value: unknown,
  fieldName: string,
  min: number,
  max: number,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  ) {
    invalidRequest(
      `Le champ "${fieldName}" doit être un nombre entre ${min} et ${max}`,
    );
  }

  return value;
}

export function readIntegerInRange(
  value: unknown,
  fieldName: string,
  min: number,
  max: number,
): number {
  const number = readNumberInRange(value, fieldName, min, max);
  if (!Number.isInteger(number)) {
    invalidRequest(
      `Le champ "${fieldName}" doit être un entier entre ${min} et ${max}`,
    );
  }

  return number;
}

export function readEnum<T extends string>(
  value: unknown,
  fieldName: string,
  values: readonly T[],
): T {
  if (typeof value !== "string" || !values.includes(value as T)) {
    invalidRequest(
      `Le champ "${fieldName}" doit être l'une des valeurs : ${values.join(", ")}`,
    );
  }

  return value as T;
}

export function readUrl(value: unknown): string {
  const url = readNonEmptyString(value, "url");
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    invalidRequest('Le champ "url" doit contenir une URL valide');
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    invalidRequest('Le champ "url" doit utiliser HTTP ou HTTPS');
  }

  return url;
}

export function readTimeZone(
  value: unknown,
  fieldName: string,
): string {
  const timeZone = readNonEmptyString(value, fieldName);
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
  } catch {
    invalidRequest(`Le champ "${fieldName}" doit être un fuseau horaire IANA valide`);
  }

  return timeZone;
}
