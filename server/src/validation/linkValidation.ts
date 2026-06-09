import { z } from "zod";
import type { Link } from "../repositories/linkRepository";
import { DEEP_LINK_DEVICES } from "../deepLinks";
import {
  enumSchema,
  nonEmptyString,
  nullableString,
  parseBody,
  parseValue,
  positionSchema,
  deepLinkUrlSchema,
  httpUrlSchema,
} from "./validation";

type LinkUpdate = Omit<Link, "id">;

const linkIdSchema = nonEmptyString("id");
const categoryIdSchema = nonEmptyString("categoryId");
const optionalCategoryIdSchema = categoryIdSchema.optional();

const deepLinkSchema = z.object({
  url: deepLinkUrlSchema,
  devices: z.array(enumSchema("devices", DEEP_LINK_DEVICES)).min(
    1,
    "Chaque deep link doit cibler au moins un appareil",
  ),
});

const linkShape = {
  categoryId: categoryIdSchema,
  title: nonEmptyString("title"),
  description: nullableString("description"),
  url: httpUrlSchema,
  domain: nullableString("domain"),
  icon: nullableString("icon"),
  position: positionSchema,
  deepLinks: z.array(deepLinkSchema).default([]),
};
function refineDeepLinks(
  data: { deepLinks: { devices: string[] }[] },
  context: z.RefinementCtx,
) {
  const devices = data.deepLinks.flatMap((deepLink) => deepLink.devices);
  if (new Set(devices).size !== devices.length) {
    context.addIssue({
      code: "custom",
      path: ["deepLinks"],
      message: "Un appareil ne peut cibler qu'un seul deep link par card",
    });
  }
}

const linkUpdateSchema = z.object(linkShape).superRefine(refineDeepLinks);
const linkCreateSchema = z
  .object({ ...linkShape, id: linkIdSchema })
  .superRefine(refineDeepLinks);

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
