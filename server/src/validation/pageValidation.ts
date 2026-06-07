import { AppError } from "../errors/AppError";
import type { Page } from "../repositories/pageRepository";

type PageUpdate = Pick<Page, "name" | "position">;

function invalidRequest(message: string): never {
  throw new AppError(400, "INVALID_REQUEST", message);
}

function readObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    invalidRequest("Le corps de la requête doit être un objet JSON");
  }

  return value as Record<string, unknown>;
}

function readNonEmptyString(
  value: unknown,
  fieldName: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    invalidRequest(`Le champ "${fieldName}" doit être une chaîne non vide`);
  }

  return value.trim();
}

function readPosition(value: unknown): number {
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

export function parsePageId(value: unknown): string {
  return readNonEmptyString(value, "id");
}

export function parsePageCreate(body: unknown): Page {
  const data = readObject(body);

  return {
    id: readNonEmptyString(data.id, "id"),
    name: readNonEmptyString(data.name, "name"),
    position: readPosition(data.position),
  };
}

export function parsePageUpdate(body: unknown): PageUpdate {
  const data = readObject(body);

  return {
    name: readNonEmptyString(data.name, "name"),
    position: readPosition(data.position),
  };
}
