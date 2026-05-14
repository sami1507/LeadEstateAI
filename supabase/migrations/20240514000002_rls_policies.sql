-- Enable Row Level Security on all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_score_reasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Helper function to get user's company IDs
CREATE OR REPLACE FUNCTION get_user_company_ids(user_uuid UUID)
RETURNS SETOF UUID AS $$
  SELECT company_id FROM company_members WHERE user_id = user_uuid;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Companies policies
CREATE POLICY "Users can view their companies"
  ON companies FOR SELECT
  USING (id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Users can update their companies"
  ON companies FOR UPDATE
  USING (id IN (SELECT get_user_company_ids(auth.uid())));

-- Company members policies
CREATE POLICY "Users can view members of their companies"
  ON company_members FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Company owners can manage members"
  ON company_members FOR ALL
  USING (
    company_id IN (
      SELECT company_id FROM company_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'manager')
    )
  );

-- Settings policies
CREATE POLICY "Users can view settings of their companies"
  ON settings FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Users can update settings of their companies"
  ON settings FOR UPDATE
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Users can insert settings for their companies"
  ON settings FOR INSERT
  WITH CHECK (company_id IN (SELECT get_user_company_ids(auth.uid())));

-- Leads policies
CREATE POLICY "Users can view leads from their companies"
  ON leads FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Users can update leads from their companies"
  ON leads FOR UPDATE
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Service role can insert leads"
  ON leads FOR INSERT
  WITH CHECK (true);

-- Conversations policies
CREATE POLICY "Users can view conversations from their companies"
  ON conversations FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Service role can manage conversations"
  ON conversations FOR ALL
  USING (true)
  WITH CHECK (true);

-- Messages policies
CREATE POLICY "Users can view messages from their companies"
  ON messages FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Service role can manage messages"
  ON messages FOR ALL
  USING (true)
  WITH CHECK (true);

-- Lead score reasons policies
CREATE POLICY "Users can view score reasons from their companies"
  ON lead_score_reasons FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Service role can manage score reasons"
  ON lead_score_reasons FOR ALL
  USING (true)
  WITH CHECK (true);

-- Notification logs policies
CREATE POLICY "Users can view notification logs from their companies"
  ON notification_logs FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Service role can manage notification logs"
  ON notification_logs FOR ALL
  USING (true)
  WITH CHECK (true);

-- Properties policies
CREATE POLICY "Users can view properties from their companies"
  ON properties FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Users can manage properties from their companies"
  ON properties FOR ALL
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())))
  WITH CHECK (company_id IN (SELECT get_user_company_ids(auth.uid())));

-- Appointments policies
CREATE POLICY "Users can view appointments from their companies"
  ON appointments FOR SELECT
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())));

CREATE POLICY "Users can manage appointments from their companies"
  ON appointments FOR ALL
  USING (company_id IN (SELECT get_user_company_ids(auth.uid())))
  WITH CHECK (company_id IN (SELECT get_user_company_ids(auth.uid())));
