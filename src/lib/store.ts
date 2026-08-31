import { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "crypto";
import type {
  Admin as DbAdmin,
  Category as DbCategory,
  Prompt as DbPrompt,
  PromptReport as DbReport,
  User as DbUser,
} from "@prisma/client";

import { getAdminCredentials } from "./auth";
import { hashPassword, looksLikeBcryptHash, verifyPassword } from "./password";
import { prisma } from "./prisma";
import {
  reportReasonFromDb,
  reportReasonToDb,
  type ActivityPrompt,
  type AdminUser,
  type AdminUserRecord,
  type AppSubscription,
  type Category,
  type Prompt,
  type PromptAdminListQuery,
  type PaginatedResult,
  type PromptReport,
  type PromptStatus,
  type PromptType,
  type PromptVariable,
  type StatusCounts,
  type User,
  type UserActivity,
  type UserAdminListQuery,
  type UserStatus,
  type UserWithActivityCounts,
} from "./types";

function toIso(date: Date): string {
  return date.toISOString();
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function rethrowKnown(error: unknown): never {
  if (isUniqueViolation(error)) {
    throw new Error("Email already in use");
  }
  throw error;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type PromptWithCategory = DbPrompt & { category: Pick<DbCategory, "name"> };

const promptWithCategory = {
  include: { category: { select: { name: true } } },
} satisfies Prisma.PromptDefaultArgs;

function toPrompt(row: PromptWithCategory): Prompt {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category.name,
    type: row.type,
    promptText: row.promptText,
    variables: (row.variables as PromptVariable[] | null) ?? [],
    thumbnail: row.thumbnail,
    exampleOutput: row.exampleOutput,
    supportedProviders: row.supportedProviders,
    tags: row.tags,
    isPremium: row.isPremium,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    popularity: row.popularity,
    favoriteCount: row.favoriteCount,
    featured: row.featured,
    status: row.status,
  };
}

function toCategory(row: DbCategory): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    icon: row.icon,
    sortOrder: row.sortOrder,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toReport(row: DbReport): PromptReport {
  return {
    id: row.id,
    promptId: row.promptId,
    reason: reportReasonFromDb(row.reason),
    createdAt: toIso(row.createdAt),
    status: row.status,
    userId: row.userId,
  };
}

function toUser(row: DbUser): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status,
    createdAt: toIso(row.createdAt),
  };
}

function toAdminRecord(row: DbAdmin): AdminUserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status,
    createdAt: toIso(row.createdAt),
    password: row.password,
  };
}

function publicAdmin(admin: AdminUserRecord): AdminUser {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    status: admin.status,
    createdAt: admin.createdAt,
  };
}

export async function listCategories(type?: PromptType): Promise<Category[]> {
  const rows = await prisma.category.findMany({
    where: type ? { type } : undefined,
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(toCategory);
}

export async function getCategory(id: string): Promise<Category | null> {
  const row = await prisma.category.findUnique({ where: { id } });
  return row ? toCategory(row) : null;
}

export async function upsertCategory(input: {
  id?: string;
  name: string;
  type: PromptType;
  icon?: string | null;
  sortOrder?: number;
}): Promise<Category> {
  const name = input.name.trim();
  if (!name) throw new Error("name is required");
  const slug = `${input.type}-${slugify(name) || "category"}`;
  const icon = input.icon?.trim() || null;
  const sortOrder = input.sortOrder ?? 0;

  try {
    if (input.id) {
      const existing = await prisma.category.findUnique({ where: { id: input.id } });
      if (!existing) throw new Error("Category not found");
      const saved = await prisma.category.update({
        where: { id: input.id },
        data: { name, slug, type: input.type, icon, sortOrder },
      });
      return toCategory(saved);
    }

    const saved = await prisma.category.create({
      data: { name, slug, type: input.type, icon, sortOrder },
    });
    return toCategory(saved);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new Error("A category with this name or slug already exists for that type");
    }
    throw error;
  }
}

export async function deleteCategory(id: string): Promise<boolean> {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return false;
  const promptCount = await prisma.prompt.count({ where: { categoryId: id } });
  if (promptCount > 0) {
    throw new Error("Cannot delete a category that still has prompts");
  }
  await prisma.category.delete({ where: { id } });
  return true;
}

async function resolveCategoryId(categoryName: string, type: PromptType): Promise<string> {
  const name = categoryName.trim() || "Uncategorized";
  const existing = await prisma.category.findFirst({
    where: { name, type },
  });
  if (existing) return existing.id;
  const created = await upsertCategory({ name, type, icon: "tag", sortOrder: 200 });
  return created.id;
}

export async function listPrompts(): Promise<Prompt[]> {
  const prompts = await prisma.prompt.findMany({
    ...promptWithCategory,
    orderBy: { popularity: "desc" },
  });
  return prompts.map(toPrompt);
}

export async function listPromptsAdmin(
  query: PromptAdminListQuery,
): Promise<PaginatedResult<Prompt>> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, query.pageSize ?? 20));
  const q = query.query?.trim();

  const where: Prisma.PromptWhereInput = {};
  if (query.type && query.type !== "all") where.type = query.type;
  if (q) {
    where.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.prompt.count({ where }),
    prisma.prompt.findMany({
      where,
      ...promptWithCategory,
      orderBy: { popularity: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(toPrompt),
    page,
    pageSize,
    total,
    hasMore: page * pageSize < total,
  };
}

export async function getPrompt(id: string): Promise<Prompt | null> {
  const prompt = await prisma.prompt.findUnique({
    where: { id },
    ...promptWithCategory,
  });
  return prompt ? toPrompt(prompt) : null;
}

export async function upsertPrompt(prompt: Prompt): Promise<Prompt> {
  const status: PromptStatus = prompt.status ?? "published";
  const categoryId = await resolveCategoryId(prompt.category, prompt.type);
  const saved = await prisma.prompt.upsert({
    where: { id: prompt.id },
    create: {
      id: prompt.id,
      title: prompt.title,
      description: prompt.description,
      categoryId,
      type: prompt.type,
      promptText: prompt.promptText,
      variables: prompt.variables ?? [],
      thumbnail: prompt.thumbnail,
      exampleOutput: prompt.exampleOutput,
      supportedProviders: prompt.supportedProviders,
      tags: prompt.tags,
      isPremium: prompt.isPremium,
      createdAt: new Date(prompt.createdAt),
      popularity: prompt.popularity,
      favoriteCount: prompt.favoriteCount,
      featured: Boolean(prompt.featured),
      status,
    },
    update: {
      title: prompt.title,
      description: prompt.description,
      categoryId,
      type: prompt.type,
      promptText: prompt.promptText,
      variables: prompt.variables ?? [],
      thumbnail: prompt.thumbnail,
      exampleOutput: prompt.exampleOutput,
      supportedProviders: prompt.supportedProviders,
      tags: prompt.tags,
      isPremium: prompt.isPremium,
      popularity: prompt.popularity,
      favoriteCount: prompt.favoriteCount,
      featured: Boolean(prompt.featured),
      status,
    },
    ...promptWithCategory,
  });
  return toPrompt(saved);
}

export async function deletePrompt(id: string): Promise<boolean> {
  try {
    await prisma.prompt.update({
      where: { id },
      data: { status: "archived" },
    });
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return false;
    }
    throw error;
  }
}

export async function listReports(): Promise<PromptReport[]> {
  const reports = await prisma.promptReport.findMany({
    orderBy: { createdAt: "desc" },
  });
  return reports.map(toReport);
}

export async function setReportStatus(
  id: string,
  status: PromptReport["status"],
): Promise<PromptReport | null> {
  try {
    const updated = await prisma.promptReport.update({
      where: { id },
      data: { status },
    });
    return toReport(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return null;
    }
    throw error;
  }
}

export function countByStatus(items: { status: UserStatus }[]): StatusCounts {
  return {
    total: items.length,
    active: items.filter((item) => item.status === "active").length,
    deactive: items.filter((item) => item.status === "deactive").length,
    blocked: items.filter((item) => item.status === "blocked").length,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function listUsers(): Promise<User[]> {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
  });
  return users.map(toUser);
}

export async function getUser(id: string): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  return user ? toUser(user) : null;
}

export async function upsertUser(user: User): Promise<User> {
  const email = normalizeEmail(user.email);
  try {
    const saved = await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        name: user.name,
        email,
        status: user.status,
        createdAt: new Date(user.createdAt),
      },
      update: {
        name: user.name,
        email,
        status: user.status,
      },
    });
    return toUser(saved);
  } catch (error) {
    rethrowKnown(error);
  }
}

export async function deleteUser(id: string): Promise<boolean> {
  try {
    await prisma.user.delete({ where: { id } });
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return false;
    }
    throw error;
  }
}

export async function setUserStatus(id: string, status: UserStatus): Promise<User | null> {
  try {
    const updated = await prisma.user.update({
      where: { id },
      data: { status },
    });
    return toUser(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return null;
    }
    throw error;
  }
}

async function ensureDefaultAdmin(): Promise<void> {
  const count = await prisma.admin.count();
  if (count > 0) return;
  const credentials = getAdminCredentials();
  await prisma.admin.create({
    data: {
      id: "admin-promptvault",
      name: "PromptVault Admin",
      email: normalizeEmail(credentials.email),
      password: await hashPassword(credentials.password),
      status: "active",
      createdAt: new Date(),
    },
  });
}

async function readAdmins(): Promise<AdminUserRecord[]> {
  await ensureDefaultAdmin();
  const admins = await prisma.admin.findMany();
  return admins.map(toAdminRecord);
}

export async function listAdmins(): Promise<AdminUser[]> {
  const admins = await readAdmins();
  return admins
    .map(publicAdmin)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getAdmin(id: string): Promise<AdminUser | null> {
  await ensureDefaultAdmin();
  const admin = await prisma.admin.findUnique({ where: { id } });
  return admin ? publicAdmin(toAdminRecord(admin)) : null;
}

export async function getActiveAdminById(id: string): Promise<AdminUser | null> {
  const admin = await prisma.admin.findUnique({ where: { id } });
  if (!admin || admin.status !== "active") return null;
  return publicAdmin(toAdminRecord(admin));
}

export async function verifyAdminLogin(
  email: string,
  password: string,
): Promise<AdminUser | null> {
  await ensureDefaultAdmin();
  const match = await prisma.admin.findUnique({
    where: { email: normalizeEmail(email) },
  });
  if (!match || match.status !== "active") return null;

  const ok = await verifyPassword(password, match.password);
  if (!ok) return null;

  if (!looksLikeBcryptHash(match.password)) {
    await prisma.admin.update({
      where: { id: match.id },
      data: { password: await hashPassword(password) },
    });
  }

  return publicAdmin(toAdminRecord(match));
}

async function activeAdminCount(exceptId?: string): Promise<number> {
  return prisma.admin.count({
    where: {
      status: "active",
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
  });
}

export async function upsertAdmin(input: {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  password?: string;
}): Promise<AdminUser> {
  await ensureDefaultAdmin();
  const email = normalizeEmail(input.email);
  const existing = await prisma.admin.findUnique({ where: { id: input.id } });

  if (!existing && !input.password?.trim()) {
    throw new Error("Password is required");
  }
  if (
    existing &&
    input.status !== "active" &&
    existing.status === "active" &&
    (await activeAdminCount(existing.id)) === 0
  ) {
    throw new Error("Cannot deactivate or block the last active admin");
  }

  const passwordHash = input.password?.trim()
    ? await hashPassword(input.password.trim())
    : undefined;

  try {
    const saved = await prisma.admin.upsert({
      where: { id: input.id },
      create: {
        id: input.id,
        name: input.name,
        email,
        status: input.status,
        password: passwordHash || "",
        createdAt: new Date(),
      },
      update: {
        name: input.name,
        email,
        status: input.status,
        ...(passwordHash ? { password: passwordHash } : {}),
      },
    });
    return publicAdmin(toAdminRecord(saved));
  } catch (error) {
    rethrowKnown(error);
  }
}

export async function deleteAdmin(id: string): Promise<boolean> {
  await ensureDefaultAdmin();
  const target = await prisma.admin.findUnique({ where: { id } });
  if (!target) return false;
  if (target.status === "active" && (await activeAdminCount(id)) === 0) {
    throw new Error("Cannot delete the last active admin");
  }
  await prisma.admin.delete({ where: { id } });
  return true;
}

export async function setAdminStatus(id: string, status: UserStatus): Promise<AdminUser | null> {
  await ensureDefaultAdmin();
  const existing = await prisma.admin.findUnique({ where: { id } });
  if (!existing) return null;
  if (status !== "active" && existing.status === "active" && (await activeAdminCount(id)) === 0) {
    throw new Error("Cannot deactivate or block the last active admin");
  }
  const updated = await prisma.admin.update({
    where: { id },
    data: { status },
  });
  return publicAdmin(toAdminRecord(updated));
}

export type PromptListQuery = import("./types").PromptListQuery;

export async function listPromptsForApp(
  query: PromptListQuery,
): Promise<PaginatedResult<Prompt>> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, query.pageSize ?? 20));
  const sort = query.sort ?? "popular";
  const q = query.query?.trim();

  const where: Prisma.PromptWhereInput = {
    status: "published",
  };
  if (query.type && query.type !== "all") where.type = query.type;
  if (query.category) where.category = { name: query.category };
  if (typeof query.featured === "boolean") where.featured = query.featured;
  if (typeof query.isPremium === "boolean") where.isPremium = query.isPremium;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { tags: { has: q } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.prompt.count({ where }),
    prisma.prompt.findMany({
      where,
      ...promptWithCategory,
      orderBy: sort === "newest" ? { createdAt: "desc" } : { popularity: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(toPrompt),
    page,
    pageSize,
    total,
    hasMore: page * pageSize < total,
  };
}

export async function createReport(input: {
  promptId: string;
  reason: PromptReport["reason"];
  userId?: string | null;
}): Promise<PromptReport> {
  const prompt = await prisma.prompt.findUnique({ where: { id: input.promptId } });
  if (!prompt) {
    throw new Error("Prompt not found");
  }
  const saved = await prisma.promptReport.create({
    data: {
      id: `rpt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      promptId: input.promptId,
      userId: input.userId ?? null,
      reason: reportReasonToDb(input.reason),
      createdAt: new Date(),
      status: "open",
    },
  });
  return toReport(saved);
}

function assertActive(user: DbUser): void {
  if (user.status !== "active") {
    throw new Error("Account is not active");
  }
}

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  return prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
}

export async function registerAppUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<User> {
  const email = normalizeEmail(input.email);
  try {
    const saved = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash: input.passwordHash,
        status: "active",
      },
    });
    return toUser(saved);
  } catch (error) {
    rethrowKnown(error);
  }
}

export async function upsertGoogleUser(input: {
  name: string;
  email: string;
  providerSub?: string | null;
}): Promise<User> {
  const email = normalizeEmail(input.email);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    assertActive(existing);
    const saved = await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: input.name.trim() || existing.name,
        providerSub: input.providerSub ?? existing.providerSub,
      },
    });
    return toUser(saved);
  }
  const saved = await prisma.user.create({
    data: {
      name: input.name.trim() || email,
      email,
      providerSub: input.providerSub ?? null,
      status: "active",
    },
  });
  return toUser(saved);
}

export async function getActiveUserById(id: string): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return null;
  if (user.status !== "active") {
    throw new Error("Account is not active");
  }
  return toUser(user);
}

function toActivityPrompt(row: {
  prompt: { id: string; title: string; type: Prompt["type"]; thumbnail: string };
  createdAt: Date;
}): ActivityPrompt {
  return {
    id: row.prompt.id,
    title: row.prompt.title,
    type: row.prompt.type,
    thumbnail: row.prompt.thumbnail,
    createdAt: toIso(row.createdAt),
  };
}

export async function listFavoriteIds(userId: string): Promise<string[]> {
  const rows = await prisma.favorite.findMany({
    where: { userId },
    select: { promptId: true },
  });
  return rows.map((row) => row.promptId);
}

export async function listUnlockIds(userId: string): Promise<string[]> {
  const rows = await prisma.unlock.findMany({
    where: { userId },
    select: { promptId: true },
  });
  return rows.map((row) => row.promptId);
}

export async function addFavorite(userId: string, promptId: string): Promise<void> {
  const prompt = await prisma.prompt.findUnique({ where: { id: promptId } });
  if (!prompt) throw new Error("Prompt not found");

  try {
    await prisma.favorite.create({ data: { userId, promptId } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      await recomputeFavoriteCount(promptId);
      return;
    }
    throw error;
  }
  await recomputeFavoriteCount(promptId);
}

export async function removeFavorite(userId: string, promptId: string): Promise<boolean> {
  try {
    await prisma.favorite.delete({
      where: { userId_promptId: { userId, promptId } },
    });
    await recomputeFavoriteCount(promptId);
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return false;
    }
    throw error;
  }
}

export async function recomputeFavoriteCount(promptId: string): Promise<void> {
  const count = await prisma.favorite.count({ where: { promptId } });
  await prisma.prompt.update({
    where: { id: promptId },
    data: { favoriteCount: count },
  });
}

export async function recomputeAllFavoriteCounts(): Promise<void> {
  const prompts = await prisma.prompt.findMany({ select: { id: true } });
  await Promise.all(prompts.map((prompt) => recomputeFavoriteCount(prompt.id)));
}

function hashGrantToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueUnlockGrant(
  userId: string,
  promptId: string,
): Promise<{ grantToken: string; expiresAt: string }> {
  const mode = process.env.UNLOCK_GRANT_MODE?.trim() || "dev";
  if (mode !== "dev") {
    throw new Error("Unlock grants require AdMob SSV in this environment");
  }

  const prompt = await prisma.prompt.findUnique({ where: { id: promptId } });
  if (!prompt || prompt.status !== "published") throw new Error("Prompt not found");

  const grantToken = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 2 * 60 * 1000);
  await prisma.unlockGrant.create({
    data: {
      userId,
      promptId,
      tokenHash: hashGrantToken(grantToken),
      expiresAt,
    },
  });
  return { grantToken, expiresAt: toIso(expiresAt) };
}

export async function addUnlockWithGrant(
  userId: string,
  promptId: string,
  grantToken: string,
): Promise<void> {
  const prompt = await prisma.prompt.findUnique({ where: { id: promptId } });
  if (!prompt) throw new Error("Prompt not found");

  const tokenHash = hashGrantToken(grantToken);
  const grant = await prisma.unlockGrant.findFirst({
    where: {
      userId,
      promptId,
      tokenHash,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!grant) {
    throw new Error("Invalid or expired unlock grant");
  }

  await prisma.$transaction([
    prisma.unlockGrant.update({
      where: { id: grant.id },
      data: { consumedAt: new Date() },
    }),
    prisma.unlock.upsert({
      where: { userId_promptId: { userId, promptId } },
      create: { userId, promptId },
      update: {},
    }),
  ]);
}

/** @deprecated use addUnlockWithGrant */
export async function addUnlock(userId: string, promptId: string): Promise<void> {
  throw new Error("Unlock requires a grantToken");
}

export async function getOrCreateSubscription(userId: string): Promise<AppSubscription> {
  const row =
    (await prisma.subscription.findUnique({ where: { userId } })) ??
    (await prisma.subscription.create({
      data: { userId, plan: "free", status: "active", source: "mock" },
    }));
  return {
    plan: row.plan,
    status: row.status,
    source: row.source,
    expiresAt: row.expiresAt ? toIso(row.expiresAt) : null,
    updatedAt: toIso(row.updatedAt),
  };
}

export async function setMockPremiumSubscription(userId: string, premium: boolean): Promise<AppSubscription> {
  const row = await prisma.subscription.upsert({
    where: { userId },
    create: {
      userId,
      plan: premium ? "premium" : "free",
      status: "active",
      source: "mock",
      expiresAt: premium ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null,
    },
    update: {
      plan: premium ? "premium" : "free",
      status: "active",
      source: "mock",
      expiresAt: premium ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null,
    },
  });
  return {
    plan: row.plan,
    status: row.status,
    source: row.source,
    expiresAt: row.expiresAt ? toIso(row.expiresAt) : null,
    updatedAt: toIso(row.updatedAt),
  };
}

export async function getUserActivity(userId: string): Promise<UserActivity> {
  const [favorites, unlocks, reports] = await Promise.all([
    prisma.favorite.findMany({
      where: { userId },
      include: { prompt: { select: { id: true, title: true, type: true, thumbnail: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.unlock.findMany({
      where: { userId },
      include: { prompt: { select: { id: true, title: true, type: true, thumbnail: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.promptReport.findMany({
      where: { userId },
      include: { prompt: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    favoriteCount: favorites.length,
    unlockCount: unlocks.length,
    reportCount: reports.length,
    favorites: favorites.map(toActivityPrompt),
    unlocks: unlocks.map(toActivityPrompt),
    reports: reports.map((report) => ({
      id: report.id,
      promptId: report.promptId,
      promptTitle: report.prompt.title,
      reason: reportReasonFromDb(report.reason),
      status: report.status,
      createdAt: toIso(report.createdAt),
    })),
  };
}

export async function listUsersWithActivityCounts(
  query: UserAdminListQuery = {},
): Promise<PaginatedResult<UserWithActivityCounts>> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, query.pageSize ?? 20));
  const q = query.query?.trim();

  const where: Prisma.UserWhereInput = {};
  if (query.status && query.status !== "all") where.status = query.status;
  if (q) {
    where.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  if (users.length === 0) {
    return { items: [], page, pageSize, total, hasMore: page * pageSize < total };
  }

  const userIds = users.map((user) => user.id);
  const [favoriteGroups, unlockGroups, reportGroups] = await Promise.all([
    prisma.favorite.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds } },
      _count: { _all: true },
    }),
    prisma.unlock.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds } },
      _count: { _all: true },
    }),
    prisma.promptReport.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds } },
      _count: { _all: true },
    }),
  ]);

  const favoriteCountByUser = new Map(favoriteGroups.map((row) => [row.userId, row._count._all]));
  const unlockCountByUser = new Map(unlockGroups.map((row) => [row.userId, row._count._all]));
  const reportCountByUser = new Map(
    reportGroups
      .filter((row): row is typeof row & { userId: string } => row.userId != null)
      .map((row) => [row.userId, row._count._all]),
  );

  return {
    items: users.map((user) => ({
      ...toUser(user),
      favoriteCount: favoriteCountByUser.get(user.id) ?? 0,
      unlockCount: unlockCountByUser.get(user.id) ?? 0,
      reportCount: reportCountByUser.get(user.id) ?? 0,
    })),
    page,
    pageSize,
    total,
    hasMore: page * pageSize < total,
  };
}

export async function getUserStatusCounts(): Promise<StatusCounts> {
  const groups = await prisma.user.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const counts: StatusCounts = { total: 0, active: 0, deactive: 0, blocked: 0 };
  for (const group of groups) {
    counts.total += group._count._all;
    if (group.status === "active") counts.active = group._count._all;
    if (group.status === "deactive") counts.deactive = group._count._all;
    if (group.status === "blocked") counts.blocked = group._count._all;
  }
  return counts;
}

export async function getAdminStatusCounts(): Promise<StatusCounts> {
  await ensureDefaultAdmin();
  const groups = await prisma.admin.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const counts: StatusCounts = { total: 0, active: 0, deactive: 0, blocked: 0 };
  for (const group of groups) {
    counts.total += group._count._all;
    if (group.status === "active") counts.active = group._count._all;
    if (group.status === "deactive") counts.deactive = group._count._all;
    if (group.status === "blocked") counts.blocked = group._count._all;
  }
  return counts;
}

export async function getDashboardCatalogueCounts(): Promise<{
  prompts: number;
  premium: number;
  featured: number;
  openReports: number;
}> {
  const [prompts, premium, featured, openReports] = await Promise.all([
    prisma.prompt.count(),
    prisma.prompt.count({ where: { isPremium: true } }),
    prisma.prompt.count({ where: { featured: true } }),
    prisma.promptReport.count({ where: { status: "open" } }),
  ]);
  return { prompts, premium, featured, openReports };
}
