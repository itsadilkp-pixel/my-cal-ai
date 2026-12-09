/// <reference types="node" />

import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

if (existsSync('.env')) process.loadEnvFile();

// Migrations need Neon's direct (unpooled) endpoint: PgBouncer transaction pooling
// does not preserve the session-level advisory lock the migrator takes. Runtime
// queries keep using the pooled DATABASE_URL (see src/db/index.ts).
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL is not set. Add it to .env before running Drizzle Kit.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  casing: 'snake_case', // must match src/db/index.ts
  dbCredentials: { url },
});
