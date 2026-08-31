import { loadEnvConfig } from "@next/env";
import bcrypt from "bcryptjs";
import { readFileSync } from "fs";
import path from "path";

import { PrismaClient, type PromptType, type ReportReason } from "@prisma/client";

loadEnvConfig(process.cwd());

const prisma = new PrismaClient();
const dataDir = path.join(process.cwd(), "data");

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(dataDir, file), "utf8")) as T;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type SeedPrompt = {
  id: string;
  title: string;
  description: string;
  category: string;
  type: "image" | "video";
  promptText: string;
  variables?: unknown;
  thumbnail: string;
  exampleOutput: string;
  supportedProviders: string[];
  tags: string[];
  isPremium: boolean;
  createdAt: string;
  popularity: number;
  favoriteCount: number;
  featured?: boolean;
};

type SeedReport = {
  id: string;
  promptId: string;
  userId?: string | null;
  reason: string;
  createdAt: string;
  status: "open" | "resolved";
};

type SeedUser = {
  id: string;
  name: string;
  email: string;
  status: "active" | "deactive" | "blocked";
  createdAt: string;
};

type SeedAdmin = SeedUser & { password: string };

type SeedCategory = {
  name: string;
  type: PromptType;
  icon: string;
  sortOrder: number;
};

const DEFAULT_CATEGORIES: SeedCategory[] = [
  { name: "Cinematic Portrait", type: "image", icon: "user", sortOrder: 10 },
  { name: "Fashion Photography", type: "image", icon: "star", sortOrder: 20 },
  { name: "Product Photography", type: "image", icon: "shopping-bag", sortOrder: 30 },
  { name: "Anime", type: "image", icon: "heart", sortOrder: 40 },
  { name: "3D Character", type: "image", icon: "cube", sortOrder: 50 },
  { name: "Movie Poster", type: "image", icon: "film", sortOrder: 60 },
  { name: "Travel", type: "image", icon: "plane", sortOrder: 70 },
  { name: "Luxury Lifestyle", type: "image", icon: "diamond", sortOrder: 80 },
  { name: "Social Media", type: "image", icon: "share-alt", sortOrder: 90 },
  { name: "Professional Headshot", type: "image", icon: "id-badge", sortOrder: 100 },
  { name: "Cinematic Video", type: "video", icon: "film", sortOrder: 10 },
  { name: "Product Advertisement", type: "video", icon: "bullhorn", sortOrder: 20 },
  { name: "Action Scene", type: "video", icon: "bolt", sortOrder: 30 },
  { name: "Travel Reel", type: "video", icon: "plane", sortOrder: 40 },
  { name: "Fashion Video", type: "video", icon: "star", sortOrder: 50 },
  { name: "Social Media Reel", type: "video", icon: "share-alt", sortOrder: 60 },
  { name: "Storytelling", type: "video", icon: "book", sortOrder: 70 },
  { name: "Music Video", type: "video", icon: "music", sortOrder: 80 },
  { name: "Animation", type: "video", icon: "magic", sortOrder: 90 },
  { name: "Camera Movement", type: "video", icon: "video-camera", sortOrder: 100 },
];

function toReportReason(reason: string): ReportReason {
  if (reason === "Broken / wrong content") return "BrokenWrongContent";
  if (
    reason === "Spam" ||
    reason === "Inappropriate" ||
    reason === "Misleading" ||
    reason === "Other" ||
    reason === "BrokenWrongContent"
  ) {
    return reason;
  }
  return "Other";
}

async function ensureCategory(name: string, type: PromptType, icon = "tag", sortOrder = 200) {
  const slug = `${type}-${slugify(name) || "category"}`;
  return prisma.category.upsert({
    where: { slug },
    create: { name, slug, type, icon, sortOrder },
    update: { name, icon, sortOrder },
  });
}

async function main() {
  const prompts = readJson<SeedPrompt[]>("prompts.json");
  const reports = readJson<SeedReport[]>("reports.json");
  const users = readJson<SeedUser[]>("users.json");
  const admins = readJson<SeedAdmin[]>("admins.json");

  for (const category of DEFAULT_CATEGORIES) {
    await ensureCategory(category.name, category.type, category.icon, category.sortOrder);
  }

  const categoryByKey = new Map<string, string>();
  const allCategories = await prisma.category.findMany();
  for (const category of allCategories) {
    categoryByKey.set(`${category.type}:${category.name}`, category.id);
  }

  for (const prompt of prompts) {
    const key = `${prompt.type}:${prompt.category}`;
    let categoryId = categoryByKey.get(key);
    if (!categoryId) {
      const created = await ensureCategory(prompt.category, prompt.type);
      categoryId = created.id;
      categoryByKey.set(key, categoryId);
    }

    await prisma.prompt.upsert({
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
        status: "published",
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
        status: "published",
      },
    });
  }

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        name: user.name,
        email: user.email.toLowerCase(),
        status: user.status,
        createdAt: new Date(user.createdAt),
      },
      update: {
        name: user.name,
        email: user.email.toLowerCase(),
        status: user.status,
      },
    });
  }

  for (const report of reports) {
    const reason = toReportReason(report.reason);
    await prisma.promptReport.upsert({
      where: { id: report.id },
      create: {
        id: report.id,
        promptId: report.promptId,
        userId: report.userId ?? null,
        reason,
        createdAt: new Date(report.createdAt),
        status: report.status,
      },
      update: {
        promptId: report.promptId,
        userId: report.userId ?? null,
        reason,
        status: report.status,
      },
    });
  }

  const sampleFavorites = [
    { userId: "user-alex-chen", promptId: "img-cinematic-portrait" },
    { userId: "user-alex-chen", promptId: "img-anime-hero" },
    { userId: "user-priya-nair", promptId: "img-product-hero" },
    { userId: "user-priya-nair", promptId: "vid-cinematic-open" },
  ];
  for (const item of sampleFavorites) {
    await prisma.favorite.upsert({
      where: { userId_promptId: { userId: item.userId, promptId: item.promptId } },
      create: item,
      update: {},
    });
  }

  const promptIds = await prisma.prompt.findMany({ select: { id: true } });
  for (const row of promptIds) {
    const count = await prisma.favorite.count({ where: { promptId: row.id } });
    await prisma.prompt.update({
      where: { id: row.id },
      data: { favoriteCount: count },
    });
  }

  const sampleUnlocks = [
    { userId: "user-alex-chen", promptId: "img-product-hero" },
    { userId: "user-alex-chen", promptId: "vid-product-ad" },
    { userId: "user-priya-nair", promptId: "img-cinematic-portrait" },
  ];
  for (const item of sampleUnlocks) {
    await prisma.unlock.upsert({
      where: { userId_promptId: { userId: item.userId, promptId: item.promptId } },
      create: item,
      update: {},
    });
  }

  for (const admin of admins) {
    const password = await bcrypt.hash(admin.password, 10);
    await prisma.admin.upsert({
      where: { id: admin.id },
      create: {
        id: admin.id,
        name: admin.name,
        email: admin.email.toLowerCase(),
        password,
        status: admin.status,
        createdAt: new Date(admin.createdAt),
      },
      update: {
        name: admin.name,
        email: admin.email.toLowerCase(),
        password,
        status: admin.status,
      },
    });
  }

  console.log(
    `Seeded ${DEFAULT_CATEGORIES.length} categories, ${prompts.length} prompts, ${reports.length} reports, ${users.length} users, ${admins.length} admins, ${sampleFavorites.length} favorites, ${sampleUnlocks.length} unlocks.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
