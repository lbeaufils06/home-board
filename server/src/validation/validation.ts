import { z, type ZodType } from "zod";
import { AppError } from "../errors/AppError";

export function invalidRequest(message: string): never {
  throw new AppError(400, "INVALID_REQUEST", message);
}

export function parseValue<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    invalidRequest(result.error.issues[0]?.message ?? "Requête invalide");
  }

  return result.data;
}

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    invalidRequest("Le corps de la requête doit être un objet JSON");
  }

  return parseValue(schema, body);
}

export function nonEmptyString(fieldName: string) {
  const message = `Le champ "${fieldName}" doit être une chaîne non vide`;
  return z.string({ error: message }).trim().min(1, message);
}

export function nullableString(fieldName: string) {
  return z.preprocess(
    (value) => value === undefined || value === "" ? null : value,
    nonEmptyString(fieldName).nullable(),
  );
}

export function optionalString(fieldName: string) {
  return z.preprocess(
    (value) => value === null || value === undefined || value === "" ? "" : value,
    z.union([z.literal(""), nonEmptyString(fieldName)]),
  );
}

export const positionSchema = z
  .number({
    error: 'Le champ "position" doit être un entier positif ou nul',
  })
  .int('Le champ "position" doit être un entier positif ou nul')
  .min(0, 'Le champ "position" doit être un entier positif ou nul');

export function booleanSchema(fieldName: string) {
  return z.boolean({
    error: `Le champ "${fieldName}" doit être un booléen`,
  });
}

export function numberInRange(fieldName: string, min: number, max: number) {
  const message =
    `Le champ "${fieldName}" doit être un nombre entre ${min} et ${max}`;
  return z.number({ error: message }).min(min, message).max(max, message);
}

export function integerInRange(fieldName: string, min: number, max: number) {
  const rangeMessage =
    `Le champ "${fieldName}" doit être un nombre entre ${min} et ${max}`;
  const integerMessage =
    `Le champ "${fieldName}" doit être un entier entre ${min} et ${max}`;
  return z
    .number({ error: rangeMessage })
    .min(min, rangeMessage)
    .max(max, rangeMessage)
    .int(integerMessage);
}

export function enumSchema<const T extends readonly [string, ...string[]]>(
  fieldName: string,
  values: T,
) {
  return z.enum(values, {
    error: `Le champ "${fieldName}" doit être l'une des valeurs : ${values.join(", ")}`,
  });
}

export const httpUrlSchema = nonEmptyString("url").superRefine((value, context) => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    context.addIssue({
      code: "custom",
      message: 'Le champ "url" doit contenir une URL valide',
    });
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    context.addIssue({
      code: "custom",
      message: 'Le champ "url" doit utiliser HTTP ou HTTPS',
    });
  }
});

// Schémas que le navigateur exécute comme du code dans un href : interdits pour
// éviter une injection (XSS) via un lien enregistré.
const DANGEROUS_URL_PROTOCOLS = new Set(["javascript:", "data:", "vbscript:"]);

// Deep link : doit utiliser un protocole d'application (obsidian://, mailto:, …),
// jamais http(s) ni un schéma exécutable par le navigateur.
export const deepLinkUrlSchema = nonEmptyString("deepLink").superRefine((value, context) => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    context.addIssue({
      code: "custom",
      message: 'Le champ "deepLink" doit contenir un deep link valide',
    });
    return;
  }

  if (url.protocol === "http:" || url.protocol === "https:") {
    context.addIssue({
      code: "custom",
      message:
        'Le champ "deepLink" doit utiliser un protocole d\'application (ex. obsidian://), pas http(s)',
    });
    return;
  }

  if (DANGEROUS_URL_PROTOCOLS.has(url.protocol)) {
    context.addIssue({
      code: "custom",
      message: 'Le champ "deepLink" utilise un schéma non autorisé',
    });
  }
});

export function timeZoneSchema(fieldName: string) {
  return nonEmptyString(fieldName).refine(
    (timeZone) => {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone }).format();
        return true;
      } catch {
        return false;
      }
    },
    `Le champ "${fieldName}" doit être un fuseau horaire IANA valide`,
  );
}
