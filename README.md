# LeadEstate AI

An AI assistant that qualifies real-estate leads. Each office gets a public chat link; the assistant talks to the customer, collects the request (buy or rent, city, budget, rooms, timeline, contact), scores the lead Hot / Warm / Cold, and hands the team a clean summary in a dashboard and by email.

The interface is Arabic-first (RTL). The assistant can run in Arabic, Hebrew or English per office.

## What it does

**For the customer** – a chat page at `/chat/<office-slug>`:

- Free conversation at first, then a short list of fixed follow-up questions once the key details are in.
- Replies in the office's language, or in the customer's language if they write in another one.
- The conversation survives a page reload.

**For the office** – a dashboard at `/dashboard`:

- **Leads** – cards with score, contact and suggested next action; search, filter by label and status, pagination.
- **Lead page** – details, AI summary, the reasons behind the score with their points, the full transcript, internal notes, status, viewing appointments, and matching listings from the office's own properties.
- **Appointments** – upcoming viewings, viewings whose time has passed and still need an outcome, and finished ones.
- **Properties** – the office's listings, used to suggest matches for each lead. The assistant never shows them to customers.
- **Settings** – office details, time zone, currency, assistant language, greeting, whether to ask for a phone number, notification email, and the chat link to share.
- **Email** – a notification when a lead leaves contact details or becomes Hot.

## Stack

Next.js 14 (App Router, Server Actions) · TypeScript (strict) · Supabase (Postgres, Auth, Row Level Security) · OpenAI (`gpt-4o-mini`) · Resend · Tailwind CSS · Vitest + PGlite for tests.

## How a message flows

```
customer ──► POST /api/chat
              1. validate input, rate-limit by session and by IP
              2. load the office by slug            (service role, server only)
              3. load the conversation from the database
              4. extract lead fields with the model → validate and sanitise
              5. merge with what is already known → rule-based score
              6. create or update the lead, score reasons, summary
              7. email the office if the lead just became contactable or Hot
              8. reply: fixed question, closing message, or model reply
```

Two design choices worth knowing:

- **The score is deterministic.** The model extracts facts; fixed rules turn them into points (`lib/lead/scoring.ts`). Every point shows up as a reason the agent can read.
- **The server never trusts the browser for history.** The conversation is read from the database on every turn, so a visitor cannot inject "system" or "assistant" messages.

## Getting started

### 1. Requirements

- Node.js 20.6 or newer
- A Supabase project
- An OpenAI API key
- A Resend API key (optional, for email notifications)

### 2. Install

```bash
git clone https://github.com/sami1507/leadestate-ai.git
cd leadestate-ai
npm install
cp .env.example .env.local   # then fill in the values
```

### 3. Database

Run the files in `supabase/migrations/` **in order** – with the Supabase CLI (`supabase db push`) or by pasting each file into the SQL editor:

| File | Purpose |
| --- | --- |
| `20240514000001_initial_schema.sql` | Tables, indexes, `updated_at` triggers |
| `20240514000002_rls_policies.sql` | First version of the RLS policies |
| `20261201000001_security_hardening.sql` | Fixes the policies, adds explicit grants, new columns |

> **Upgrading an existing database:** apply `20261201000001_security_hardening.sql` **before** deploying this version of the code. The code reads columns that the migration adds (`companies.timezone`, `companies.currency`, `leads.notes`, `properties.listing_type`).

`supabase/seed.sql` adds a demo office (`alfa-real-estate`) with sample leads and properties. It is optional.

### 4. Create an office and its owner

```bash
npm run create-company -- \
  --name "Alfa Real Estate" \
  --slug alfa-real-estate \
  --email owner@example.com
```

This creates the company, its settings and the owner's login, and prints the chat link and a one-time password. Options: `--password`, `--language ar|he|en`, `--timezone Asia/Jerusalem`, `--currency ILS`.

### 5. Run

```bash
npm run dev
```

- Chat: `http://localhost:3000/chat/<slug>`
- Dashboard: `http://localhost:3000/login`

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript, strict mode |
| `npm run lint` | ESLint |
| `npm test` | Unit tests and database policy tests |
| `npm run create-company` | Create an office and its owner account |

## Security model

Every table has Row Level Security enabled. The rules, in short:

- **Anonymous visitors have no database access at all.** The public chat goes through the server, which uses the service-role key and returns only what the chat needs.
- **Signed-in users see only their own office.** All policies are scoped to `authenticated` and to the companies the user belongs to.
- **Roles:** `owner` and `manager` can edit the office and its settings; `agent` can work with leads, appointments and properties; only an `owner` can manage members.
- **Column-level grants** keep server-owned fields server-owned: a member can change a lead's `status` and `notes` but not its score, and nobody can change their own `subscription_plan` or `lead_limit` through the API.
- **Server Actions** re-check the session and validate input with zod; writes go through the user's own client, so RLS applies to them too.
- **Customer-supplied text** is escaped before it goes into notification emails, and model output is validated before it is stored.

`tests/rls.test.ts` runs the real migrations on an in-process Postgres (PGlite) and checks these rules for each role, with and without Supabase's legacy default grants.

### Known limitations

- The rate limiter is in-memory (`lib/security/rate-limit.ts`). It works on a single server; on serverless hosting each instance counts separately. Use a shared store such as Upstash Redis before taking real traffic.
- `lead_limit` is displayed (leads this month against the plan's allowance) but not enforced.
- Team management has no interface yet: add members with SQL or the Supabase dashboard.
- `npm audit` reports Next.js advisories that are fixed only in newer major versions. Upgrading from Next.js 14 is the first item on the roadmap.

## Project structure

```
app/
  api/chat/            chat endpoint and history
  chat/[companySlug]/  public chat page
  dashboard/           leads, lead page, appointments, properties, settings
  login/               sign in
components/            chat window, dashboard widgets, UI primitives
lib/
  ai/                  OpenAI provider and prompts
  auth/                session and company lookup
  lead/                extraction, sanitising, scoring
  properties/          lead-to-listing matching
  supabase/            browser, server, service-role and middleware clients
  i18n/                assistant and chat strings (ar / he / en)
scripts/               create-company
supabase/              migrations and seed
tests/                 unit tests and RLS tests
middleware.ts          session refresh and dashboard gate
```

## Roadmap

- Upgrade to a supported Next.js version
- Shared rate limiting and lead-limit enforcement
- Team management page (invite, roles)
- WhatsApp and Instagram channels (today the office shares the chat link there)
- Dashboard translations

## License

MIT – see [LICENSE](LICENSE).
