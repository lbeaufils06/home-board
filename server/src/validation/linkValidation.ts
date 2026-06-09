import { z } from "zod";
import type { Link } from "../repositories/linkRepository";
import {
  nonEmptyString,
  nullableString,
  parseBody,
  parseValue,
  positionSchema,
  urlSchema,
  httpUrlSchema,
} from "./validation";

type LinkUpdate = Omit<Link, "id">;

const linkIdSchema = nonEmptyString("id");
const categoryIdSchema = nonEmptyString("categoryId");
const optionalCategoryIdSchema = categoryIdSchema.optional();
const linkUpdateSchema = z.object({
  categoryId: categoryIdSchema,
  title: nonEmptyString("title"),
  description: nullableString("description"),
  url: urlSchema,
  domain: nullableString("domain"),
  icon: nullableString("icon"),
  position: positionSchema,
});
const linkCreateSchema = linkUpdateSchema.extend({
  id: linkIdSchema,
});

export function parseLinkId(value: unknown): string {
  return parseValue(linkIdSchema, value);
}

export function parseRemoteImageUrl(value: unknown): string {
  return parseValue(httpUrlSchema, value);
}

export function parseOptionalCategoryId(
  value: unknown,
): string | undefined {
  return parseValue(optionalCategoryIdSchema, value);
}

export function parseLinkCreate(body: unknown): Link {
  return parseBody(linkCreateSchema, body);
}

export function parseLinkUpdate(body: unknown): LinkUpdate {
  return parseBody(linkUpdateSchema, body);
}
