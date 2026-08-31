import { z } from "zod";

export const reportReasons = [
  "Spam",
  "Inappropriate",
  "Misleading",
  "Broken / wrong content",
  "Other",
] as const;

export const promptIdSchema = z.string().trim().min(1);
export const idTokenSchema = z.object({ idToken: z.string().trim().min(20) });
export const promptIdBodySchema = z.object({ promptId: promptIdSchema });
export const unlockBodySchema = z.object({
  promptId: promptIdSchema,
  grantToken: z.string().trim().min(10),
});
export const reportBodySchema = z.object({
  promptId: promptIdSchema,
  reason: z.enum(reportReasons),
});
export const mockSubscriptionBodySchema = z.object({
  premium: z.boolean(),
});
export const loginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export const registerBodySchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email(),
  password: z.string().min(6),
});

export const promptsQuerySchema = z.object({
  type: z.enum(["image", "video", "all"]).optional(),
  category: z.string().optional(),
  featured: z.enum(["true", "false"]).optional(),
  isPremium: z.enum(["true", "false"]).optional(),
  query: z.string().optional(),
  sort: z.enum(["newest", "popular"]).optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(50).optional(),
});

export const categoriesQuerySchema = z.object({
  type: z.enum(["image", "video"]).optional(),
});

export const categoryBodySchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1),
  type: z.enum(["image", "video"]),
  icon: z.string().trim().optional().nullable(),
  sortOrder: z.coerce.number().int().optional(),
});

export type PromptContract = {
  id: string;
  title: string;
  description: string;
  category: string;
  type: "image" | "video";
  promptText: string;
  thumbnail: string;
  exampleOutput: string;
  supportedProviders: string[];
  tags: string[];
  isPremium: boolean;
  createdAt: string;
  popularity: number;
  favoriteCount: number;
  featured?: boolean;
  status?: "draft" | "published" | "archived";
};

export function parseOrError<T>(
  schema: z.ZodType<T>,
  data: unknown,
): { ok: true; data: T } | { ok: false; error: string } {
  const result = schema.safeParse(data);
  if (!result.success) {
    return { ok: false, error: result.error.issues[0]?.message ?? "Invalid request" };
  }
  return { ok: true, data: result.data };
}
