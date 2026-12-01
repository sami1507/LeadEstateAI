import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './helpers/test-db'

describe('supabase/seed.sql', () => {
  let t: TestDb

  beforeAll(async () => {
    t = await createTestDb('explicit-grants-only')
    await t.db.exec(readFileSync(path.resolve(__dirname, '../supabase/seed.sql'), 'utf8'))
  })

  afterAll(async () => {
    await t.close()
  })

  it('loads on top of the migrations', async () => {
    const [counts] = (
      await t.db.query<Record<string, number>>(`
        SELECT
          (SELECT count(*)::int FROM companies) AS companies,
          (SELECT count(*)::int FROM settings) AS settings,
          (SELECT count(*)::int FROM leads) AS leads,
          (SELECT count(*)::int FROM lead_score_reasons) AS reasons,
          (SELECT count(*)::int FROM properties) AS properties
      `)
    ).rows

    expect(counts).toEqual({ companies: 1, settings: 1, leads: 3, reasons: 13, properties: 4 })
  })

  it('gives the demo company the default time zone and currency', async () => {
    const { rows } = await t.db.query(`SELECT timezone, currency FROM companies`)
    expect(rows).toEqual([{ timezone: 'Asia/Jerusalem', currency: 'ILS' }])
  })
})
