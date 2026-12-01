#!/usr/bin/env node
// Creates an office (company + settings) and its first owner account.
//
//   npm run create-company -- --name "Alfa Real Estate" --slug alfa-real-estate --email owner@example.com
//
// Optional: --password <password>  --language ar|he|en  --timezone Asia/Jerusalem  --currency ILS
//
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or
// SUPABASE_SECRET_KEY) from .env.local. The service key bypasses RLS, so run
// this only from a trusted machine and never expose it to the browser.

import { randomBytes } from 'node:crypto'
import { parseArgs } from 'node:util'
import { createClient } from '@supabase/supabase-js'

const OPENING_HOOKS = {
  ar: (name) =>
    `أهلاً بك في ${name} 👋\nسأساعدك خلال أقل من دقيقة نرتّب طلبك ونوصله للفريق بالشكل الصحيح.\n\nأول سؤال: هل تبحث عن شراء أم إيجار؟`,
  he: (name) =>
    `ברוכים הבאים ל-${name} 👋\nבפחות מדקה נסדר את הבקשה שלכם ונעביר אותה לצוות.\n\nשאלה ראשונה: מחפשים לקנות או לשכור?`,
  en: (name) =>
    `Welcome to ${name} 👋\nIn under a minute I will organise your request and pass it to the team.\n\nFirst question: are you looking to buy or rent?`,
}

function fail(message) {
  console.error(`\nError: ${message}\n`)
  process.exit(1)
}

const { values } = parseArgs({
  options: {
    name: { type: 'string' },
    slug: { type: 'string' },
    email: { type: 'string' },
    password: { type: 'string' },
    language: { type: 'string', default: 'ar' },
    timezone: { type: 'string', default: 'Asia/Jerusalem' },
    currency: { type: 'string', default: 'ILS' },
  },
})

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  fail('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (see .env.example).')
}
if (!values.name || values.name.trim().length < 2) fail('--name is required (at least 2 characters).')
if (!values.slug || !/^[a-z0-9-]{2,50}$/.test(values.slug)) {
  fail('--slug is required: 2-50 characters, lowercase letters, numbers and hyphens only.')
}
if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) fail('--email must be a valid address.')
if (!(values.language in OPENING_HOOKS)) fail('--language must be ar, he or en.')
if (values.password && values.password.length < 8) fail('--password must be at least 8 characters.')
try {
  new Intl.DateTimeFormat('en-US', { timeZone: values.timezone })
} catch {
  fail(`--timezone "${values.timezone}" is not a valid IANA time zone.`)
}

const name = values.name.trim()
const email = values.email.trim().toLowerCase()

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const { data: taken, error: slugError } = await supabase
  .from('companies')
  .select('id')
  .eq('slug', values.slug)
  .maybeSingle()
if (slugError) fail(`Could not check the slug: ${slugError.message}`)
if (taken) fail(`The slug "${values.slug}" is already used by another office.`)

// --- Owner account -----------------------------------------------------------
let userId
let createdUser = false
let generatedPassword = null

const password = values.password ?? (generatedPassword = randomBytes(12).toString('base64url'))
const { data: created, error: createError } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
})

if (created?.user) {
  userId = created.user.id
  createdUser = true
} else {
  // The account may already exist (an owner joining a second office).
  generatedPassword = null
  for (let page = 1; page <= 20 && !userId; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error) fail(`Could not create or find the user: ${createError?.message ?? error.message}`)
    userId = data.users.find((user) => user.email?.toLowerCase() === email)?.id
    if (data.users.length < 200) break
  }
  if (!userId) fail(`Could not create the user: ${createError?.message ?? 'unknown error'}`)
}

// --- Company, settings, membership ------------------------------------------
async function rollback(companyId) {
  if (companyId) await supabase.from('companies').delete().eq('id', companyId)
  if (createdUser) await supabase.auth.admin.deleteUser(userId)
}

const { data: company, error: companyError } = await supabase
  .from('companies')
  .insert({
    name,
    slug: values.slug,
    contact_email: email,
    default_language: values.language,
    timezone: values.timezone,
    currency: values.currency.toUpperCase(),
  })
  .select('id')
  .single()

if (companyError) {
  await rollback(null)
  fail(`Could not create the company: ${companyError.message}`)
}

const { error: settingsError } = await supabase.from('settings').insert({
  company_id: company.id,
  opening_hook: OPENING_HOOKS[values.language](name),
  notification_email: email,
  assistant_language: values.language,
  ask_for_phone: true,
})

if (settingsError) {
  await rollback(company.id)
  fail(`Could not create the settings: ${settingsError.message}`)
}

const { error: memberError } = await supabase
  .from('company_members')
  .insert({ company_id: company.id, user_id: userId, role: 'owner' })

if (memberError) {
  await rollback(company.id)
  fail(`Could not add the owner to the company: ${memberError.message}`)
}

const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')

console.log(`
Office created.

  Name:       ${name}
  Chat link:  ${appUrl}/chat/${values.slug}
  Dashboard:  ${appUrl}/login
  Owner:      ${email}${createdUser ? '' : ' (existing account, password unchanged)'}`)

if (generatedPassword) {
  console.log(`  Password:   ${generatedPassword}

This password is shown once. Hand it to the owner over a private channel.`)
}
console.log('')
