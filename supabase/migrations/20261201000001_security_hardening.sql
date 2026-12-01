-- =============================================================================
-- Security hardening + schema additions
--
-- Why this migration exists:
--   1. The original "Service role can ..." policies used USING (true) with no
--      TO clause, so they applied to every role. Anyone holding the public
--      (anon) key could read and write conversations, messages, score reasons
--      and notification logs of every company, and insert leads anywhere.
--      The service role bypasses RLS, so it never needed those policies.
--   2. "Company owners can manage members" queried company_members from inside
--      a policy on company_members, which Postgres rejects at query time with
--      "infinite recursion detected in policy".
--   3. get_user_company_ids(uuid) was a SECURITY DEFINER function in the
--      exposed schema that returned the companies of ANY user id passed in.
--   4. UPDATE on companies was table-wide, so a member could change their own
--      subscription_plan / lead_limit through the Data API.
--   5. Supabase no longer grants table privileges to the API roles by default
--      on new projects, so the grants are now explicit.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. New columns
-- -----------------------------------------------------------------------------
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Jerusalem',
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'ILS';

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS listing_type TEXT NOT NULL DEFAULT 'sale',
  ADD COLUMN IF NOT EXISTS description TEXT;

-- -----------------------------------------------------------------------------
-- 2. Value constraints (NOT VALID: enforced for new writes, existing rows are
--    left alone so the migration cannot fail on old data)
-- -----------------------------------------------------------------------------
ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE public.leads ADD CONSTRAINT leads_status_check
  CHECK (status IN ('new', 'contacted', 'viewing_scheduled', 'closed', 'not_relevant')) NOT VALID;

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_label_check;
ALTER TABLE public.leads ADD CONSTRAINT leads_label_check
  CHECK (label IN ('Hot', 'Warm', 'Cold')) NOT VALID;

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_score_check;
ALTER TABLE public.leads ADD CONSTRAINT leads_score_check
  CHECK (score BETWEEN 0 AND 100) NOT VALID;

ALTER TABLE public.company_members DROP CONSTRAINT IF EXISTS company_members_role_check;
ALTER TABLE public.company_members ADD CONSTRAINT company_members_role_check
  CHECK (role IN ('owner', 'manager', 'agent')) NOT VALID;

ALTER TABLE public.settings DROP CONSTRAINT IF EXISTS settings_assistant_language_check;
ALTER TABLE public.settings ADD CONSTRAINT settings_assistant_language_check
  CHECK (assistant_language IN ('ar', 'he', 'en')) NOT VALID;

ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_role_check;
ALTER TABLE public.messages ADD CONSTRAINT messages_role_check
  CHECK (role IN ('user', 'assistant', 'system')) NOT VALID;

ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE public.appointments ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('requested', 'confirmed', 'completed', 'cancelled')) NOT VALID;

ALTER TABLE public.properties DROP CONSTRAINT IF EXISTS properties_status_check;
ALTER TABLE public.properties ADD CONSTRAINT properties_status_check
  CHECK (status IN ('available', 'reserved', 'sold', 'rented', 'archived')) NOT VALID;

ALTER TABLE public.properties DROP CONSTRAINT IF EXISTS properties_listing_type_check;
ALTER TABLE public.properties ADD CONSTRAINT properties_listing_type_check
  CHECK (listing_type IN ('sale', 'rent')) NOT VALID;

-- -----------------------------------------------------------------------------
-- 3. Indexes for the dashboard queries and foreign keys
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_leads_company_created ON public.leads (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_company_session ON public.conversations (company_id, session_id);
CREATE INDEX IF NOT EXISTS idx_conversations_lead_id ON public.conversations (lead_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_company_id ON public.messages (company_id);
CREATE INDEX IF NOT EXISTS idx_lead_score_reasons_lead_id ON public.lead_score_reasons (lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_score_reasons_company_id ON public.lead_score_reasons (company_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_company_id ON public.notification_logs (company_id);
CREATE INDEX IF NOT EXISTS idx_properties_company_status ON public.properties (company_id, status);
CREATE INDEX IF NOT EXISTS idx_appointments_company_scheduled ON public.appointments (company_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_lead_id ON public.appointments (lead_id);

-- -----------------------------------------------------------------------------
-- 4. Drop every existing policy (they are recreated below)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their companies" ON public.companies;
DROP POLICY IF EXISTS "Users can update their companies" ON public.companies;
DROP POLICY IF EXISTS "Users can view members of their companies" ON public.company_members;
DROP POLICY IF EXISTS "Company owners can manage members" ON public.company_members;
DROP POLICY IF EXISTS "Users can view settings of their companies" ON public.settings;
DROP POLICY IF EXISTS "Users can update settings of their companies" ON public.settings;
DROP POLICY IF EXISTS "Users can insert settings for their companies" ON public.settings;
DROP POLICY IF EXISTS "Users can view leads from their companies" ON public.leads;
DROP POLICY IF EXISTS "Users can update leads from their companies" ON public.leads;
DROP POLICY IF EXISTS "Service role can insert leads" ON public.leads;
DROP POLICY IF EXISTS "Users can view conversations from their companies" ON public.conversations;
DROP POLICY IF EXISTS "Service role can manage conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users can view messages from their companies" ON public.messages;
DROP POLICY IF EXISTS "Service role can manage messages" ON public.messages;
DROP POLICY IF EXISTS "Users can view score reasons from their companies" ON public.lead_score_reasons;
DROP POLICY IF EXISTS "Service role can manage score reasons" ON public.lead_score_reasons;
DROP POLICY IF EXISTS "Users can view notification logs from their companies" ON public.notification_logs;
DROP POLICY IF EXISTS "Service role can manage notification logs" ON public.notification_logs;
DROP POLICY IF EXISTS "Users can view properties from their companies" ON public.properties;
DROP POLICY IF EXISTS "Users can manage properties from their companies" ON public.properties;
DROP POLICY IF EXISTS "Users can view appointments from their companies" ON public.appointments;
DROP POLICY IF EXISTS "Users can manage appointments from their companies" ON public.appointments;

DROP POLICY IF EXISTS companies_select_member ON public.companies;
DROP POLICY IF EXISTS companies_update_admin ON public.companies;
DROP POLICY IF EXISTS company_members_select_member ON public.company_members;
DROP POLICY IF EXISTS company_members_insert_owner ON public.company_members;
DROP POLICY IF EXISTS company_members_update_owner ON public.company_members;
DROP POLICY IF EXISTS company_members_delete_owner ON public.company_members;
DROP POLICY IF EXISTS settings_select_member ON public.settings;
DROP POLICY IF EXISTS settings_insert_admin ON public.settings;
DROP POLICY IF EXISTS settings_update_admin ON public.settings;
DROP POLICY IF EXISTS leads_select_member ON public.leads;
DROP POLICY IF EXISTS leads_update_member ON public.leads;
DROP POLICY IF EXISTS conversations_select_member ON public.conversations;
DROP POLICY IF EXISTS messages_select_member ON public.messages;
DROP POLICY IF EXISTS lead_score_reasons_select_member ON public.lead_score_reasons;
DROP POLICY IF EXISTS notification_logs_select_member ON public.notification_logs;
DROP POLICY IF EXISTS properties_select_member ON public.properties;
DROP POLICY IF EXISTS properties_insert_member ON public.properties;
DROP POLICY IF EXISTS properties_update_member ON public.properties;
DROP POLICY IF EXISTS properties_delete_member ON public.properties;
DROP POLICY IF EXISTS appointments_select_member ON public.appointments;
DROP POLICY IF EXISTS appointments_insert_member ON public.appointments;
DROP POLICY IF EXISTS appointments_update_member ON public.appointments;
DROP POLICY IF EXISTS appointments_delete_member ON public.appointments;

-- The old helper leaked membership of arbitrary users through the Data API.
DROP FUNCTION IF EXISTS public.get_user_company_ids(UUID);

-- -----------------------------------------------------------------------------
-- 5. RLS helper functions, in a schema the Data API does not expose.
--    SECURITY DEFINER is required so the lookup on company_members does not
--    re-enter the company_members policies; each function only ever answers
--    for the calling user (auth.uid()).
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.user_company_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT cm.company_id
  FROM public.company_members AS cm
  WHERE cm.user_id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.user_admin_company_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT cm.company_id
  FROM public.company_members AS cm
  WHERE cm.user_id = (SELECT auth.uid())
    AND cm.role IN ('owner', 'manager');
$$;

CREATE OR REPLACE FUNCTION private.user_owner_company_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT cm.company_id
  FROM public.company_members AS cm
  WHERE cm.user_id = (SELECT auth.uid())
    AND cm.role = 'owner';
$$;

REVOKE ALL ON FUNCTION private.user_company_ids() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.user_admin_company_ids() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.user_owner_company_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.user_company_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION private.user_admin_company_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION private.user_owner_company_ids() TO authenticated;

ALTER FUNCTION public.update_updated_at_column() SET search_path = '';

-- -----------------------------------------------------------------------------
-- 6. Table privileges
--    anon gets nothing: the public chat talks to the database only through the
--    server (service role). authenticated gets the minimum the dashboard needs.
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.companies,
  public.company_members,
  public.settings,
  public.leads,
  public.conversations,
  public.messages,
  public.lead_score_reasons,
  public.notification_logs,
  public.properties,
  public.appointments
FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.companies,
  public.company_members,
  public.settings,
  public.leads,
  public.conversations,
  public.messages,
  public.lead_score_reasons,
  public.notification_logs,
  public.properties,
  public.appointments
TO service_role;

GRANT SELECT ON TABLE
  public.companies,
  public.company_members,
  public.settings,
  public.leads,
  public.conversations,
  public.messages,
  public.lead_score_reasons,
  public.notification_logs,
  public.properties,
  public.appointments
TO authenticated;

-- Plan, lead limit, slug and is_active stay server-side only.
GRANT UPDATE (name, logo_url, default_language, contact_email, phone, timezone, currency)
  ON TABLE public.companies TO authenticated;

GRANT INSERT (company_id, user_id, role), UPDATE (role), DELETE
  ON TABLE public.company_members TO authenticated;

GRANT INSERT, UPDATE ON TABLE public.settings TO authenticated;

-- Score, label and the extracted fields are written by the server only.
GRANT UPDATE (status, notes) ON TABLE public.leads TO authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE public.properties TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.appointments TO authenticated;

-- -----------------------------------------------------------------------------
-- 7. Policies (all scoped TO authenticated; the service role bypasses RLS)
-- -----------------------------------------------------------------------------

-- companies
CREATE POLICY companies_select_member ON public.companies
  FOR SELECT TO authenticated
  USING (id IN (SELECT private.user_company_ids()));

CREATE POLICY companies_update_admin ON public.companies
  FOR UPDATE TO authenticated
  USING (id IN (SELECT private.user_admin_company_ids()))
  WITH CHECK (id IN (SELECT private.user_admin_company_ids()));

-- company_members
CREATE POLICY company_members_select_member ON public.company_members
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY company_members_insert_owner ON public.company_members
  FOR INSERT TO authenticated
  WITH CHECK (company_id IN (SELECT private.user_owner_company_ids()));

CREATE POLICY company_members_update_owner ON public.company_members
  FOR UPDATE TO authenticated
  USING (company_id IN (SELECT private.user_owner_company_ids()))
  WITH CHECK (company_id IN (SELECT private.user_owner_company_ids()));

CREATE POLICY company_members_delete_owner ON public.company_members
  FOR DELETE TO authenticated
  USING (company_id IN (SELECT private.user_owner_company_ids()));

-- settings
CREATE POLICY settings_select_member ON public.settings
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY settings_insert_admin ON public.settings
  FOR INSERT TO authenticated
  WITH CHECK (company_id IN (SELECT private.user_admin_company_ids()));

CREATE POLICY settings_update_admin ON public.settings
  FOR UPDATE TO authenticated
  USING (company_id IN (SELECT private.user_admin_company_ids()))
  WITH CHECK (company_id IN (SELECT private.user_admin_company_ids()));

-- leads (inserted by the server; members can read and update status/notes)
CREATE POLICY leads_select_member ON public.leads
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY leads_update_member ON public.leads
  FOR UPDATE TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()))
  WITH CHECK (company_id IN (SELECT private.user_company_ids()));

-- conversations / messages / score reasons / notification logs: read-only
CREATE POLICY conversations_select_member ON public.conversations
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY messages_select_member ON public.messages
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY lead_score_reasons_select_member ON public.lead_score_reasons
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY notification_logs_select_member ON public.notification_logs
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

-- properties
CREATE POLICY properties_select_member ON public.properties
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY properties_insert_member ON public.properties
  FOR INSERT TO authenticated
  WITH CHECK (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY properties_update_member ON public.properties
  FOR UPDATE TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()))
  WITH CHECK (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY properties_delete_member ON public.properties
  FOR DELETE TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

-- appointments (the lead must belong to the same company)
CREATE POLICY appointments_select_member ON public.appointments
  FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));

CREATE POLICY appointments_insert_member ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id IN (SELECT private.user_company_ids())
    AND EXISTS (
      SELECT 1 FROM public.leads AS l
      WHERE l.id = appointments.lead_id
        AND l.company_id = appointments.company_id
    )
  );

CREATE POLICY appointments_update_member ON public.appointments
  FOR UPDATE TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()))
  WITH CHECK (
    company_id IN (SELECT private.user_company_ids())
    AND EXISTS (
      SELECT 1 FROM public.leads AS l
      WHERE l.id = appointments.lead_id
        AND l.company_id = appointments.company_id
    )
  );

CREATE POLICY appointments_delete_member ON public.appointments
  FOR DELETE TO authenticated
  USING (company_id IN (SELECT private.user_company_ids()));
