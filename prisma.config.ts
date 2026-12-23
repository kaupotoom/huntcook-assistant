import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Read directly so that `prisma generate` also works during the build,
  // when DATABASE_URL is not needed yet.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
