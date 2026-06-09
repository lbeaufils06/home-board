import { z } from "zod";
import { nonEmptyString, parseBody, positionSchema } from "./validation";

const positionedItemSchema = z.object({
  id: nonEmptyString("id"),
  position: positionSchema,
});

const categoryOrderSchema = positionedItemSchema.extend({
  pageId: nonEmptyString("pageId"),
});

const linkOrderSchema = positionedItemSchema.extend({
  categoryId: nonEmptyString("categoryId"),
});

const dashboardOrderSchema = z.object({
  revision: positionSchema,
  pages: z.array(positionedItemSchema),
  categories: z.array(categoryOrderSchema),
  links: z.array(linkOrderSchema),
});

export type DashboardOrder = z.infer<typeof dashboardOrderSchema>;

export function parseDashboardOrder(body: unknown): DashboardOrder {
  return parseBody(dashboardOrderSchema, body);
}
