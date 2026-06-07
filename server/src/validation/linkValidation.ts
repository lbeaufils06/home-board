import type { Link } from "../repositories/linkRepository";
import {
  readNonEmptyString,
  readNullableString,
  readObject,
  readPosition,
  readUrl,
} from "./validation";

type LinkUpdate = Omit<Link, "id">;

export function parseLinkId(value: unknown): string {
  return readNonEmptyString(value, "id");
}

export function parseOptionalCategoryId(
  value: unknown,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return readNonEmptyString(value, "categoryId");
}

function parseLinkData(data: Record<string, unknown>): LinkUpdate {
  return {
    categoryId: readNonEmptyString(data.categoryId, "categoryId"),
    title: readNonEmptyString(data.title, "title"),
    description: readNullableString(data.description, "description"),
    url: readUrl(data.url),
    domain: readNullableString(data.domain, "domain"),
    icon: readNullableString(data.icon, "icon"),
    position: readPosition(data.position),
  };
}

export function parseLinkCreate(body: unknown): Link {
  const data = readObject(body);

  return {
    id: readNonEmptyString(data.id, "id"),
    ...parseLinkData(data),
  };
}

export function parseLinkUpdate(body: unknown): LinkUpdate {
  return parseLinkData(readObject(body));
}
