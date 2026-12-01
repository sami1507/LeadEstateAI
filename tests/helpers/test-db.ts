import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp'

const MIGRATIONS_DIR = path.resolve(__dirname, '../../supabase/migrations')

/**
 * The parts of a Supabase project that the migrations rely on:
 * the three API roles, the auth schema and auth.uid().
 */
const SUPABASE_BOOTSTRAP = `
  CREATE ROLE anon NOLOGIN;
  CREATE ROLE authenticated NOLOGIN;
  CREATE ROLE service_role NOLOGIN BYPASSRLS;

  CREATE SCHEMA auth;
  CREATE TABLE auth.users (id UUID PRIMARY KEY, email TEXT);
  CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID
  $$;

  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
`

/**
 * Older Supabase projects grant everything on new public tables and functions
 * to the API roles. Newer projects grant nothing. The policies must hold in
 * both setups, so the tests run against each.
 */
const LEGACY_DEFAULT_GRANTS = `
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
`

export type GrantMode = 'legacy-default-grants' | 'explicit-grants-only'
export type ApiRole = 'anon' | 'authenticated' | 'service_role'

export interface TestDb {
  db: PGlite
  /** Runs one statement as an API role, optionally as a signed-in user. */
  as: (role: ApiRole, userId: string | null, sql: string, params?: unknown[]) => Promise<Record<string, any>[]>
  close: () => Promise<void>
}

export async function createTestDb(mode: GrantMode): Promise<TestDb> {
  const db = new PGlite({ extensions: { uuid_ossp } })

  await db.exec(SUPABASE_BOOTSTRAP)
  if (mode === 'legacy-default-grants') {
    await db.exec(LEGACY_DEFAULT_GRANTS)
  }

  const migrations = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  for (const file of migrations) {
    await db.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'))
  }

  async function as(role: ApiRole, userId: string | null, sql: string, params: unknown[] = []) {
    await db.query(`SELECT set_config('request.jwt.claim.sub', $1, false)`, [userId ?? ''])
    await db.exec(`SET ROLE ${role}`)
    try {
      const result = await db.query<Record<string, any>>(sql, params as any[])
      return result.rows
    } finally {
      await db.exec('RESET ROLE')
    }
  }

  return { db, as, close: () => db.close() }
}
