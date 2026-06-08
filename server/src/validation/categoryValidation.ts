import { z } from "zod";
import type { Category } from "../repositories/categoryRepository";
import {
  nonEmptyString,
  parseBody,
  parseValue,
  positionSchema,
} from "./validation";

type CategoryUpdate = Omit<Category, "id">;

const categoryIdSchema = nonEmptyString("id");
const pageIdSchema = nonEmptyString("pageId");
const optionalPageIdSchema = pageIdSchema.optional();
const categoryUpdateSchema = z.object({
  pageId: pageIdSchema,
  name: nonEmptyString("name"),
  position: positionSchema,
});
const categoryCreateSchema = categoryUpdateSchema.extend({
  id: categoryIdSchema,
});

export function parseCategoryId(value: unknown): string {
  return parseValue(categoryIdSchema, value);
}

export function parseOptionalPageId(value: unknown): string | undefined {
  return parseValue(optionalPageIdSchema, value);
}

export function parseCategoryCreate(body: unknown): Category {
  return parseBody(categoryCreateSchema, body);
}

export function parseCategoryUpdate(body: unknown): CategoryUpdate {
  return parseBody(categoryUpdateSchema, body);
}
