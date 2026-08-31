export type PromptType = "image" | "video";
export type PromptStatus = "draft" | "published" | "archived";

export type PromptVariable = {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
};

export type Prompt = {
  id: string;
  title: string;
  description: string;
  category: string;
  type: PromptType;
  promptText: string;
  variables?: PromptVariable[];
  thumbnail: string;
  exampleOutput: string;
  supportedProviders: string[];
  tags: string[];
  isPremium: boolean;
  createdAt: string;
  updatedAt?: string;
  popularity: number;
  favoriteCount: number;
  featured?: boolean;
  status?: PromptStatus;
};

export const PROMPT_STATUSES = ["draft", "published", "archived"] as const;

export const REPORT_REASONS = [
  "Spam",
  "Inappropriate",
  "Misleading",
  "Broken / wrong content",
  "Other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];
export type ReportStatus = "open" | "resolved";

export type DbReportReason =
  | "Spam"
  | "Inappropriate"
  | "Misleading"
  | "BrokenWrongContent"
  | "Other";

export function reportReasonToDb(reason: ReportReason): DbReportReason {
  if (reason === "Broken / wrong content") return "BrokenWrongContent";
  return reason;
}

export function reportReasonFromDb(reason: string): ReportReason {
  if (reason === "BrokenWrongContent") return "Broken / wrong content";
  if ((REPORT_REASONS as readonly string[]).includes(reason)) {
    return reason as ReportReason;
  }
  return "Other";
}

export type PromptReport = {
  id: string;
  promptId: string;
  reason: ReportReason;
  createdAt: string;
  status: ReportStatus;
  userId?: string | null;
};

export type ActivityPrompt = {
  id: string;
  title: string;
  type: PromptType;
  thumbnail: string;
  createdAt: string;
};

export type ActivityReport = {
  id: string;
  promptId: string;
  promptTitle: string;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
};

export type UserActivity = {
  favoriteCount: number;
  unlockCount: number;
  reportCount: number;
  favorites: ActivityPrompt[];
  unlocks: ActivityPrompt[];
  reports: ActivityReport[];
};

export type UserWithActivityCounts = User & {
  favoriteCount: number;
  unlockCount: number;
  reportCount: number;
};

export const USER_STATUSES = ["active", "deactive", "blocked"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export function isUserStatus(value: unknown): value is UserStatus {
  return typeof value === "string" && (USER_STATUSES as readonly string[]).includes(value);
}

export type StatusCounts = {
  total: number;
  active: number;
  deactive: number;
  blocked: number;
};

export type User = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  createdAt: string;
};

export type AppSubscription = {
  plan: "free" | "premium";
  status: "active" | "canceled" | "expired";
  source: "mock" | "store" | "admin";
  expiresAt: string | null;
  updatedAt: string;
};

export type PaginatedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
};

export type PromptListQuery = {
  type?: PromptType | "all";
  category?: string;
  featured?: boolean;
  isPremium?: boolean;
  query?: string;
  sort?: "popular" | "newest";
  page?: number;
  pageSize?: number;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  createdAt: string;
};

export type AdminUserRecord = AdminUser & {
  password: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  type: PromptType;
  icon: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type PromptAdminListQuery = {
  query?: string;
  type?: PromptType | "all";
  page?: number;
  pageSize?: number;
};

export type UserAdminListQuery = {
  query?: string;
  status?: UserStatus | "all";
  page?: number;
  pageSize?: number;
};
