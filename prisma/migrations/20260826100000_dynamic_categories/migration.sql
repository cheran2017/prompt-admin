-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "PromptType" NOT NULL,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_type_sortOrder_idx" ON "categories"("type", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_type_key" ON "categories"("name", "type");

-- Seed default categories (hardcoded lists + any already used by prompts)
INSERT INTO "categories" ("id", "name", "slug", "type", "icon", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('cat-img-cinematic-portrait', 'Cinematic Portrait', 'image-cinematic-portrait', 'image', 'user', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-fashion-photography', 'Fashion Photography', 'image-fashion-photography', 'image', 'star', 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-product-photography', 'Product Photography', 'image-product-photography', 'image', 'shopping-bag', 30, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-anime', 'Anime', 'image-anime', 'image', 'heart', 40, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-3d-character', '3D Character', 'image-3d-character', 'image', 'cube', 50, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-movie-poster', 'Movie Poster', 'image-movie-poster', 'image', 'film', 60, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-travel', 'Travel', 'image-travel', 'image', 'plane', 70, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-luxury-lifestyle', 'Luxury Lifestyle', 'image-luxury-lifestyle', 'image', 'diamond', 80, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-social-media', 'Social Media', 'image-social-media', 'image', 'share-alt', 90, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-img-professional-headshot', 'Professional Headshot', 'image-professional-headshot', 'image', 'id-badge', 100, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-cinematic-video', 'Cinematic Video', 'video-cinematic-video', 'video', 'film', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-product-advertisement', 'Product Advertisement', 'video-product-advertisement', 'video', 'bullhorn', 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-action-scene', 'Action Scene', 'video-action-scene', 'video', 'bolt', 30, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-travel-reel', 'Travel Reel', 'video-travel-reel', 'video', 'plane', 40, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-fashion-video', 'Fashion Video', 'video-fashion-video', 'video', 'star', 50, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-social-media-reel', 'Social Media Reel', 'video-social-media-reel', 'video', 'share-alt', 60, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-storytelling', 'Storytelling', 'video-storytelling', 'video', 'book', 70, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-music-video', 'Music Video', 'video-music-video', 'video', 'music', 80, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-animation', 'Animation', 'video-animation', 'video', 'magic', 90, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-camera-movement', 'Camera Movement', 'video-camera-movement', 'video', 'video-camera', 100, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- Insert any distinct prompt categories not already seeded
INSERT INTO "categories" ("id", "name", "slug", "type", "icon", "sortOrder", "createdAt", "updatedAt")
SELECT
  'cat-' || lower(p.type::text) || '-' || regexp_replace(lower(p.category), '[^a-z0-9]+', '-', 'g'),
  p.category,
  lower(p.type::text) || '-' || regexp_replace(lower(p.category), '[^a-z0-9]+', '-', 'g'),
  p.type,
  'tag',
  200,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT "category", "type"
  FROM "Prompt"
  WHERE "category" IS NOT NULL AND trim("category") <> ''
) AS p
WHERE NOT EXISTS (
  SELECT 1 FROM "categories" c
  WHERE c."name" = p.category AND c."type" = p.type
);

-- Ensure Uncategorized exists for orphans
INSERT INTO "categories" ("id", "name", "slug", "type", "icon", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('cat-img-uncategorized', 'Uncategorized', 'image-uncategorized', 'image', 'tag', 999, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-vid-uncategorized', 'Uncategorized', 'video-uncategorized', 'video', 'tag', 999, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- Add categoryId column (nullable during backfill)
ALTER TABLE "Prompt" ADD COLUMN "categoryId" TEXT;

-- Backfill from matching category name + type
UPDATE "Prompt" AS p
SET "categoryId" = c."id"
FROM "categories" AS c
WHERE c."name" = p."category" AND c."type" = p."type";

-- Fallback to Uncategorized for the prompt's type
UPDATE "Prompt" AS p
SET "categoryId" = CASE
  WHEN p."type" = 'video' THEN 'cat-vid-uncategorized'
  ELSE 'cat-img-uncategorized'
END
WHERE p."categoryId" IS NULL;

-- Make required and drop old string column
ALTER TABLE "Prompt" ALTER COLUMN "categoryId" SET NOT NULL;

ALTER TABLE "Prompt" DROP COLUMN "category";

-- CreateIndex
CREATE INDEX "Prompt_categoryId_idx" ON "Prompt"("categoryId");

-- AddForeignKey
ALTER TABLE "Prompt" ADD CONSTRAINT "Prompt_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
