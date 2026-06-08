import { z } from "zod";
import type { Page } from "../repositories/pageRepository";
import {
  nonEmptyString,
  parseBody,
  parseValue,
  positionSchema,
} from "./validation";

type PageUpdate = Pick<Page, "name" | "position">;

const pageIdSchema = nonEmptyString("id");
const pageUpdateSchema = z.object({
  name: nonEmptyString("name"),
  position: positionSchema,
});
const pageCreateSchema = pageUpdateSchema.extend({
  id: pageIdSchema,
});

export function parsePageId(value: unknown): string {
  return parseValue(pageIdSchema, value);
}

export function parsePageCreate(body: unknown): Page {
  return parseBody(pageCreateSchema, body);
}

export function parsePageUpdate(body: unknown): PageUpdate {
  return parseBody(pageUpdateSchema, body);
}
