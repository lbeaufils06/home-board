import type { Category } from "../repositories/categoryRepository";
import {
  readNonEmptyString,
  readObject,
  readPosition,
} from "./validation";

type CategoryUpdate = Omit<Category, "id">;

export function parseCategoryId(value: unknown): string {
  return readNonEmptyString(value, "id");
}

export function parseOptionalPageId(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return readNonEmptyString(value, "pageId");
}

export function parseCategoryCreate(body: unknown): Category {
  const data = readObject(body);

  return {
    id: readNonEmptyString(data.id, "id"),
    pageId: readNonEmptyString(data.pageId, "pageId"),
    name: readNonEmptyString(data.name, "name"),
    position: readPosition(data.position),
  };
}

export function parseCategoryUpdate(body: unknown): CategoryUpdate {
  const data = readObject(body);

  return {
    pageId: readNonEmptyString(data.pageId, "pageId"),
    name: readNonEmptyString(data.name, "name"),
    position: readPosition(data.position),
  };
}
