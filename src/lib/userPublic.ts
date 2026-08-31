import type { User as DbUser } from "@prisma/client";

import type { User } from "./types";

export function toPublicUser(row: DbUser): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}
