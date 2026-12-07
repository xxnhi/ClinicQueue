import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // prisma generate không cần kết nối DB; migrate/seed thì cần DATABASE_URL trong .env
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
