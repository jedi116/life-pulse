import { z } from "zod";

export const fieldTypeEnum = z.enum([
  "number",
  "duration",
  "boolean",
  "rating",
  "text",
  "counter",
  "checklist",
  "select",
  "multi_select",
  "time_of_day",
  "photo",
  "percentage"
]);

export const goalOperatorEnum = z.enum(["gte", "lte", "eq", "truthy", "between"]);
export const cadenceEnum = z.enum(["daily", "weekly"]);

export const fieldSchema = z.object({
  id: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  label: z.string().min(1).max(100),
  type: fieldTypeEnum,
  unit: z.string().max(20).optional(),
  options: z.array(z.string().max(50)).optional(),
  ratingMax: z.number().int().min(2).max(10).optional(),
  placeholder: z.string().max(200).optional(),
  required: z.boolean(),
  sortOrder: z.number().int().min(0)
});

export const goalSchema = z.object({
  id: z.string().min(1).max(64),
  fieldId: z.string().min(1),
  cadence: cadenceEnum,
  operator: goalOperatorEnum,
  target: z.number(),
  targetMax: z.number().optional(),
  label: z.string().max(100).optional()
});

export const reminderSchema = z.object({
  id: z.string().min(1).max(64),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  days: z.array(z.number().int().min(0).max(6)),
  message: z.string().min(1).max(200),
  enabled: z.boolean()
});

export const moduleConfigSchema = z.object({
  name: z.string().min(1).max(100),
  icon: z.string().min(1).max(10),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  weight: z.number().min(1).max(10),
  description: z.string().max(300).optional(),
  fields: z.array(fieldSchema).min(1).max(30),
  goals: z.array(goalSchema).max(30),
  reminders: z.array(reminderSchema).max(10)
});

export const importFileSchema = z
  .object({
    lifepulse_version: z.string(),
    type: z.enum(["module_config", "module_bundle"]),
    exportedAt: z.string(),
    module: moduleConfigSchema.optional(),
    modules: z.array(moduleConfigSchema).optional()
  })
  .refine(
    (data) =>
      (data.type === "module_config" && Boolean(data.module)) ||
      (data.type === "module_bundle" && Boolean(data.modules)),
    {
      message: "Must include module for a single config or modules for a bundle"
    }
  );

