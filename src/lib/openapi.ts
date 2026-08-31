import { promises as fs } from "fs";
import path from "path";

import { load } from "js-yaml";

export type OpenApiSpecs = {
  admin: Record<string, unknown>;
  mobile: Record<string, unknown>;
};

export async function loadOpenApiSpecs(): Promise<OpenApiSpecs> {
  const dir = path.join(process.cwd(), "openapi");
  const [adminRaw, mobileRaw] = await Promise.all([
    fs.readFile(path.join(dir, "admin.yaml"), "utf8"),
    fs.readFile(path.join(dir, "mobile.yaml"), "utf8"),
  ]);
  return {
    admin: load(adminRaw) as Record<string, unknown>,
    mobile: load(mobileRaw) as Record<string, unknown>,
  };
}
