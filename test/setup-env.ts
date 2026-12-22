import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile();

// e2e tests wipe their tables, so they run against their own database.
const url = new URL(process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL!);
if (!process.env.TEST_DATABASE_URL) url.pathname = '/turnos_test';
process.env.DATABASE_URL = url.toString();
process.env.JWT_SECRET ??= 'e2e-secret-at-least-32-bytes-long!!';
