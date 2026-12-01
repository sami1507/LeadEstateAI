import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type GrantMode, type TestDb } from './helpers/test-db'

const COMPANY_A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const COMPANY_B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
const OWNER_A = '11111111-1111-1111-1111-111111111111'
const AGENT_A = '22222222-2222-2222-2222-222222222222'
const OWNER_B = '33333333-3333-3333-3333-333333333333'
const OUTSIDER = '44444444-4444-4444-4444-444444444444'
const LEAD_A = 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1'
const LEAD_B = 'b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1'
const CONVERSATION_B = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'

const SEED = `
  INSERT INTO auth.users (id, email) VALUES
    ('${OWNER_A}', 'owner-a@example.com'),
    ('${AGENT_A}', 'agent-a@example.com'),
    ('${OWNER_B}', 'owner-b@example.com'),
    ('${OUTSIDER}', 'outsider@example.com');

  INSERT INTO companies (id, name, slug) VALUES
    ('${COMPANY_A}', 'Company A', 'company-a'),
    ('${COMPANY_B}', 'Company B', 'company-b');

  INSERT INTO company_members (company_id, user_id, role) VALUES
    ('${COMPANY_A}', '${OWNER_A}', 'owner'),
    ('${COMPANY_A}', '${AGENT_A}', 'agent'),
    ('${COMPANY_B}', '${OWNER_B}', 'owner');

  INSERT INTO settings (company_id, opening_hook) VALUES
    ('${COMPANY_A}', 'hello from A'),
    ('${COMPANY_B}', 'hello from B');

  INSERT INTO leads (id, company_id, name, phone, score, label) VALUES
    ('${LEAD_A}', '${COMPANY_A}', 'Lead A', '+972500000001', 60, 'Warm'),
    ('${LEAD_B}', '${COMPANY_B}', 'Lead B', '+972500000002', 85, 'Hot');

  INSERT INTO conversations (id, company_id, lead_id, session_id) VALUES
    ('${CONVERSATION_B}', '${COMPANY_B}', '${LEAD_B}', 'session-b-0001');

  INSERT INTO messages (company_id, conversation_id, role, content) VALUES
    ('${COMPANY_B}', '${CONVERSATION_B}', 'user', 'private message of company B');

  INSERT INTO lead_score_reasons (company_id, lead_id, reason, weight) VALUES
    ('${COMPANY_B}', '${LEAD_B}', 'gave a phone number', 15);

  INSERT INTO notification_logs (company_id, lead_id, channel, recipient, status) VALUES
    ('${COMPANY_B}', '${LEAD_B}', 'email', 'owner-b@example.com', 'sent');

  INSERT INTO properties (company_id, title, city, price) VALUES
    ('${COMPANY_B}', 'Flat in company B', 'Haifa', 900000);
`

const TABLES = [
  'companies',
  'company_members',
  'settings',
  'leads',
  'conversations',
  'messages',
  'lead_score_reasons',
  'notification_logs',
  'properties',
  'appointments',
]

describe.each<GrantMode>(['legacy-default-grants', 'explicit-grants-only'])(
  'row level security (%s)',
  (mode) => {
    let t: TestDb

    beforeAll(async () => {
      t = await createTestDb(mode)
      await t.db.exec(SEED)
    })

    afterAll(async () => {
      await t.close()
    })

    describe('anonymous visitors (public key only)', () => {
      it.each(TABLES)('cannot read %s', async (table) => {
        await expect(t.as('anon', null, `SELECT * FROM ${table}`)).rejects.toThrow(/permission denied/)
      })

      it('cannot insert leads or messages', async () => {
        await expect(
          t.as('anon', null, `INSERT INTO leads (company_id, name) VALUES ('${COMPANY_B}', 'spam')`)
        ).rejects.toThrow(/permission denied/)
        await expect(
          t.as(
            'anon',
            null,
            `INSERT INTO messages (company_id, conversation_id, role, content)
             VALUES ('${COMPANY_B}', '${CONVERSATION_B}', 'assistant', 'spoofed')`
          )
        ).rejects.toThrow(/permission denied/)
      })

      it('cannot look up which companies a user belongs to', async () => {
        await expect(t.as('anon', null, `SELECT get_user_company_ids('${OWNER_B}')`)).rejects.toThrow(
          /does not exist/
        )
        await expect(t.as('anon', null, `SELECT private.user_company_ids()`)).rejects.toThrow(
          /permission denied/
        )
      })
    })

    describe('tenant isolation between companies', () => {
      it('lets a member read only their own company', async () => {
        const companies = await t.as('authenticated', OWNER_A, 'SELECT id FROM companies')
        expect(companies.map((row) => row.id)).toEqual([COMPANY_A])

        const leads = await t.as('authenticated', OWNER_A, 'SELECT id FROM leads')
        expect(leads.map((row) => row.id)).toEqual([LEAD_A])
      })

      it.each(['conversations', 'messages', 'lead_score_reasons', 'notification_logs', 'properties'])(
        'hides %s of another company',
        async (table) => {
          expect(await t.as('authenticated', OWNER_A, `SELECT * FROM ${table}`)).toEqual([])
          expect((await t.as('authenticated', OWNER_B, `SELECT * FROM ${table}`)).length).toBe(1)
        }
      )

      it('reads company_members without recursing', async () => {
        const members = await t.as('authenticated', AGENT_A, 'SELECT user_id FROM company_members ORDER BY user_id')
        expect(members.map((row) => row.user_id)).toEqual([OWNER_A, AGENT_A])
      })

      it('shows nothing to a signed-in user without a company', async () => {
        for (const table of TABLES) {
          expect(await t.as('authenticated', OUTSIDER, `SELECT * FROM ${table}`)).toEqual([])
        }
      })

      it('does not let a member update another company\'s lead', async () => {
        const updated = await t.as(
          'authenticated',
          OWNER_A,
          `UPDATE leads SET status = 'closed' WHERE id = '${LEAD_B}' RETURNING id`
        )
        expect(updated).toEqual([])
      })
    })

    describe('leads', () => {
      it('lets a member update status and notes', async () => {
        const updated = await t.as(
          'authenticated',
          AGENT_A,
          `UPDATE leads SET status = 'contacted', notes = 'called, will visit' WHERE id = '${LEAD_A}' RETURNING status, notes`
        )
        expect(updated).toEqual([{ status: 'contacted', notes: 'called, will visit' }])
      })

      it('does not let a member rewrite the score, label or company', async () => {
        await expect(
          t.as('authenticated', AGENT_A, `UPDATE leads SET score = 100, label = 'Hot' WHERE id = '${LEAD_A}'`)
        ).rejects.toThrow(/permission denied/)
        await expect(
          t.as('authenticated', AGENT_A, `UPDATE leads SET company_id = '${COMPANY_B}' WHERE id = '${LEAD_A}'`)
        ).rejects.toThrow(/permission denied/)
      })

      it('does not let a member insert or delete leads directly', async () => {
        await expect(
          t.as('authenticated', OWNER_A, `INSERT INTO leads (company_id, name) VALUES ('${COMPANY_A}', 'manual')`)
        ).rejects.toThrow(/permission denied/)
        await expect(t.as('authenticated', OWNER_A, `DELETE FROM leads WHERE id = '${LEAD_A}'`)).rejects.toThrow(
          /permission denied/
        )
      })

      it('rejects an unknown status', async () => {
        await expect(
          t.as('authenticated', AGENT_A, `UPDATE leads SET status = 'whatever' WHERE id = '${LEAD_A}'`)
        ).rejects.toThrow(/leads_status_check/)
      })
    })

    describe('company and settings', () => {
      it('lets an owner edit the company profile', async () => {
        const updated = await t.as(
          'authenticated',
          OWNER_A,
          `UPDATE companies SET name = 'Company A2', timezone = 'Asia/Dubai', currency = 'AED'
           WHERE id = '${COMPANY_A}' RETURNING name, timezone, currency`
        )
        expect(updated).toEqual([{ name: 'Company A2', timezone: 'Asia/Dubai', currency: 'AED' }])
      })

      it('does not let anyone raise their own plan or lead limit', async () => {
        await expect(
          t.as('authenticated', OWNER_A, `UPDATE companies SET lead_limit = 999999 WHERE id = '${COMPANY_A}'`)
        ).rejects.toThrow(/permission denied/)
        await expect(
          t.as(
            'authenticated',
            OWNER_A,
            `UPDATE companies SET subscription_plan = 'enterprise' WHERE id = '${COMPANY_A}'`
          )
        ).rejects.toThrow(/permission denied/)
      })

      it('keeps agents read-only on company and settings', async () => {
        const company = await t.as(
          'authenticated',
          AGENT_A,
          `UPDATE companies SET name = 'hijacked' WHERE id = '${COMPANY_A}' RETURNING id`
        )
        expect(company).toEqual([])

        const settings = await t.as(
          'authenticated',
          AGENT_A,
          `UPDATE settings SET opening_hook = 'hijacked' WHERE company_id = '${COMPANY_A}' RETURNING id`
        )
        expect(settings).toEqual([])
      })

      it('lets an owner upsert settings the way the settings page does', async () => {
        const upserted = await t.as(
          'authenticated',
          OWNER_A,
          `INSERT INTO settings (company_id, opening_hook, assistant_language, ask_for_phone)
           VALUES ('${COMPANY_A}', 'upserted hook', 'he', false)
           ON CONFLICT (company_id) DO UPDATE
             SET opening_hook = EXCLUDED.opening_hook,
                 assistant_language = EXCLUDED.assistant_language,
                 ask_for_phone = EXCLUDED.ask_for_phone
           RETURNING opening_hook, assistant_language, ask_for_phone`
        )
        expect(upserted).toEqual([{ opening_hook: 'upserted hook', assistant_language: 'he', ask_for_phone: false }])

        await expect(
          t.as(
            'authenticated',
            OWNER_A,
            `UPDATE settings SET assistant_language = 'fr' WHERE company_id = '${COMPANY_A}'`
          )
        ).rejects.toThrow(/settings_assistant_language_check/)
      })

      it('lets an owner edit only their own settings', async () => {
        const own = await t.as(
          'authenticated',
          OWNER_A,
          `UPDATE settings SET opening_hook = 'new hook' WHERE company_id = '${COMPANY_A}' RETURNING opening_hook`
        )
        expect(own).toEqual([{ opening_hook: 'new hook' }])

        const other = await t.as(
          'authenticated',
          OWNER_A,
          `UPDATE settings SET opening_hook = 'hijacked' WHERE company_id = '${COMPANY_B}' RETURNING id`
        )
        expect(other).toEqual([])
      })
    })

    describe('team membership', () => {
      it('does not let an agent add members or promote themselves', async () => {
        await expect(
          t.as(
            'authenticated',
            AGENT_A,
            `INSERT INTO company_members (company_id, user_id, role) VALUES ('${COMPANY_A}', '${OUTSIDER}', 'agent')`
          )
        ).rejects.toThrow(/row-level security/)

        const promoted = await t.as(
          'authenticated',
          AGENT_A,
          `UPDATE company_members SET role = 'owner' WHERE user_id = '${AGENT_A}' RETURNING id`
        )
        expect(promoted).toEqual([])
      })

      it('does not let a user join another company', async () => {
        await expect(
          t.as(
            'authenticated',
            OUTSIDER,
            `INSERT INTO company_members (company_id, user_id, role) VALUES ('${COMPANY_B}', '${OUTSIDER}', 'owner')`
          )
        ).rejects.toThrow(/row-level security/)
      })

      it('lets an owner add a member to their own company only', async () => {
        const added = await t.as(
          'authenticated',
          OWNER_B,
          `INSERT INTO company_members (company_id, user_id, role)
           VALUES ('${COMPANY_B}', '${OUTSIDER}', 'agent') RETURNING role`
        )
        expect(added).toEqual([{ role: 'agent' }])

        await expect(
          t.as(
            'authenticated',
            OWNER_B,
            `INSERT INTO company_members (company_id, user_id, role) VALUES ('${COMPANY_A}', '${OWNER_B}', 'owner')`
          )
        ).rejects.toThrow(/row-level security/)

        await t.db.exec(`DELETE FROM company_members WHERE user_id = '${OUTSIDER}'`)
      })
    })

    describe('properties and appointments', () => {
      it('lets a member manage properties of their own company only', async () => {
        const created = await t.as(
          'authenticated',
          AGENT_A,
          `INSERT INTO properties (company_id, title, city, price, listing_type)
           VALUES ('${COMPANY_A}', 'Flat in A', 'Nazareth', 4500, 'rent') RETURNING id`
        )
        expect(created.length).toBe(1)

        await expect(
          t.as(
            'authenticated',
            AGENT_A,
            `INSERT INTO properties (company_id, title) VALUES ('${COMPANY_B}', 'planted in B')`
          )
        ).rejects.toThrow(/row-level security/)

        const deleted = await t.as(
          'authenticated',
          OWNER_B,
          `DELETE FROM properties WHERE id = '${created[0].id}' RETURNING id`
        )
        expect(deleted).toEqual([])
      })

      it('only schedules appointments for leads of the same company', async () => {
        const created = await t.as(
          'authenticated',
          AGENT_A,
          `INSERT INTO appointments (company_id, lead_id, scheduled_at, status)
           VALUES ('${COMPANY_A}', '${LEAD_A}', now() + interval '1 day', 'confirmed') RETURNING id`
        )
        expect(created.length).toBe(1)

        await expect(
          t.as(
            'authenticated',
            AGENT_A,
            `INSERT INTO appointments (company_id, lead_id, scheduled_at)
             VALUES ('${COMPANY_A}', '${LEAD_B}', now() + interval '1 day')`
          )
        ).rejects.toThrow(/row-level security/)

        expect(await t.as('authenticated', OWNER_B, 'SELECT id FROM appointments')).toEqual([])
      })
    })

    describe('server (service role)', () => {
      it('can write leads, conversations and messages for any company', async () => {
        const lead = await t.as(
          'service_role',
          null,
          `INSERT INTO leads (company_id, name, score, label) VALUES ('${COMPANY_A}', 'From chat', 40, 'Cold') RETURNING id`
        )
        const conversation = await t.as(
          'service_role',
          null,
          `INSERT INTO conversations (company_id, lead_id, session_id)
           VALUES ('${COMPANY_A}', '${lead[0].id}', 'session-a-0001') RETURNING id`
        )
        const message = await t.as(
          'service_role',
          null,
          `INSERT INTO messages (company_id, conversation_id, role, content)
           VALUES ('${COMPANY_A}', '${conversation[0].id}', 'user', 'hi') RETURNING id`
        )
        expect(message.length).toBe(1)

        const companies = await t.as('service_role', null, `SELECT slug FROM companies ORDER BY slug`)
        expect(companies.map((row) => row.slug)).toEqual(['company-a', 'company-b'])
      })
    })
  }
)
