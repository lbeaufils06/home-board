import { z } from "zod";
import type { Link, LinkDeviceScope } from "../repositories/linkRepository";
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

// Deep link : URL à protocole d'application (homeassistant://, obsidian://, mailto:, …),
// optionnelle. deepLinkUrlSchema refuse http(s) et les schémas dangereux.
const deepLinkSchema = z.preprocess(
  (value) => (value === undefined || value === null || value === "" ? null : value),
  deepLinkUrlSchema.nullable(),
);
// Appareils ciblés par le deep link : sous-ensemble de {mobile, tablet, desktop}.
const deepLinkScopeSchema = z.preprocess(
  (value) => (value === undefined ? null : value),
  z.array(enumSchema("deepLinkScope", ["mobile", "tablet", "desktop"])).nullable(),
);

const linkShape = {
  categoryId: categoryIdSchema,
  title: nonEmptyString("title"),
  description: nullableString("description"),
  url: httpUrlSchema,
  domain: nullableString("domain"),
  icon: nullableString("icon"),
  position: positionSchema,
  deepLink: deepLinkSchema,
  deepLinkScope: deepLinkScopeSchema,
};

// Règle de cohérence : un deep link exige au moins un appareil cible.
function refineDeepLink(
  data: { deepLink: string | null; deepLinkScope: LinkDeviceScope[] | null },
  context: z.RefinementCtx,
) {
  if (data.deepLink && (!data.deepLinkScope || data.deepLinkScope.length === 0)) {
    context.addIssue({
      code: "custom",
      path: ["deepLinkScope"],
      message:
        'Le champ "deepLinkScope" doit cibler au moins un appareil lorsqu\'un deep link est défini',
    });
  }
}

const linkUpdateSchema = z.object(linkShape).superRefine(refineDeepLink);
const linkCreateSchema = z
  .object({ ...linkShape, id: linkIdSchema })
  .superRefine(refineDeepLink);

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
