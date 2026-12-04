import { defineConfig } from "prisma/config";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("./lib/loadEnvironment")();

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
