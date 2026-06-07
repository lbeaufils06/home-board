import type { Page } from "../repositories/pageRepository";
import {
  readNonEmptyString,
  readObject,
  readPosition,
} from "./validation";

type PageUpdate = Pick<Page, "name" | "position">;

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
