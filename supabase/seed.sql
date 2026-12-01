-- Seed data for development and testing
-- Note: for real offices use `npm run create-company` (see README)

-- Insert sample company
INSERT INTO companies (id, name, slug, default_language, contact_email, phone, subscription_plan, lead_limit, is_active)
VALUES 
  ('550e8400-e29b-41d4-a716-446655440000', 'Alfa Real Estate', 'alfa-real-estate', 'ar', 'info@alfa-realestate.example', '+972-50-1234567', 'starter', 300, true);

-- Insert company settings
INSERT INTO settings (company_id, opening_hook, notification_email, assistant_language, ask_for_phone)
VALUES 
  ('550e8400-e29b-41d4-a716-446655440000', 
   'أهلاً بك في Alfa Real Estate 👋
بدل ما تضيع وقتك بين إعلانات كثيرة، سأساعدك خلال أقل من دقيقة نرتّب طلبك ونوصله للفريق بالشكل الصحيح.

أول سؤال: هل تبحث عن شراء أم إيجار؟',
   'leads@alfa-realestate.example',
   'ar',
   true);

-- Note: this seed creates the demo company but no login. To sign in to the
-- dashboard, link a user to it:
-- 1. Create a user in Supabase (Authentication > Users > Add user)
-- 2. Insert a company_members row with that user's UUID:
--
-- INSERT INTO company_members (company_id, user_id, role)
-- VALUES ('550e8400-e29b-41d4-a716-446655440000', '<user-uuid>', 'owner');
--
-- For a real office use `npm run create-company` instead: it creates the
-- company, its settings and the owner account in one step.

-- Insert sample leads for testing
INSERT INTO leads (company_id, name, phone, intent, city, area, budget_min, budget_max, budget_text, rooms, timeline, property_type, score, label, status, summary, suggested_next_action)
VALUES 
  -- Hot lead
  ('550e8400-e29b-41d4-a716-446655440000',
   'أحمد محمود',
   '+972-50-9876543',
   'rent',
   'حيفا',
   'وادي النسناس',
   4000,
   5000,
   '4000-5000 شيكل',
   '3',
   'خلال أسبوعين',
   'شقة',
   87,
   'Hot',
   'new',
   'عميل جاد يبحث عن شقة 3 غرف للإيجار في حيفا، منطقة وادي النسناس. الميزانية واضحة 4000-5000 شيكل. موعد الدخول خلال أسبوعين. قدم رقم هاتف وأبدى استعداد للمعاينة.',
   'الاتصال فوراً لترتيب معاينة. العميل جاهز ولديه موعد دخول قريب.'),
  
  -- Warm lead
  ('550e8400-e29b-41d4-a716-446655440000',
   'سارة عبد الله',
   '+972-54-1112233',
   'buy',
   'الناصرة',
   NULL,
   800000,
   1000000,
   'حوالي 800 ألف - مليون',
   '4',
   'خلال 3-6 أشهر',
   'شقة',
   68,
   'Warm',
   'new',
   'عميلة تبحث عن شراء شقة 4 غرف في الناصرة. الميزانية معقولة لكن الموعد ليس عاجل (3-6 أشهر). لم تحدد منطقة بعد.',
   'إرسال خيارات متاحة في الناصرة ومتابعة بعد أسبوع.'),
  
  -- Cold lead
  ('550e8400-e29b-41d4-a716-446655440000',
   NULL,
   NULL,
   'unknown',
   NULL,
   NULL,
   NULL,
   NULL,
   NULL,
   NULL,
   'بس بتفرج',
   NULL,
   25,
   'Cold',
   'new',
   'عميل غير جدي، قال إنه "بس بتفرج". لم يقدم أي تفاصيل واضحة ولا معلومات تواصل.',
   'لا حاجة لمتابعة عاجلة. يمكن إرسال رسالة عامة بعد فترة.');

-- Insert sample score reasons
INSERT INTO lead_score_reasons (company_id, lead_id, reason, weight)
SELECT 
  '550e8400-e29b-41d4-a716-446655440000',
  id,
  unnest(ARRAY[
    'قدم رقم هاتف',
    'حدد ميزانية واضحة',
    'حدد منطقة محددة',
    'موعد دخول قريب',
    'طلب معاينة'
  ]),
  unnest(ARRAY[15, 20, 15, 15, 20])
FROM leads 
WHERE name = 'أحمد محمود';

INSERT INTO lead_score_reasons (company_id, lead_id, reason, weight)
SELECT 
  '550e8400-e29b-41d4-a716-446655440000',
  id,
  unnest(ARRAY[
    'قدم رقم هاتف',
    'حدد ميزانية واضحة',
    'موعد دخول بعيد نسبياً',
    'لم يحدد منطقة بعد'
  ]),
  unnest(ARRAY[15, 20, -10, -5])
FROM leads 
WHERE name = 'سارة عبد الله';

INSERT INTO lead_score_reasons (company_id, lead_id, reason, weight)
SELECT 
  '550e8400-e29b-41d4-a716-446655440000',
  id,
  unnest(ARRAY[
    'لم يقدم معلومات تواصل',
    'قال "بس بتفرج"',
    'لم يحدد أي تفاصيل',
    'غير جدي'
  ]),
  unnest(ARRAY[-15, -20, -10, -20])
FROM leads 
WHERE phone IS NULL AND intent = 'unknown';

-- Insert sample properties (used for the "matching properties" suggestions)
INSERT INTO properties (company_id, title, city, area, price, rooms, property_type, listing_type, status)
VALUES
  ('550e8400-e29b-41d4-a716-446655440000', 'شقة 3 غرف مع شرفة', 'حيفا', 'وادي النسناس', 4500, '3', 'شقة', 'rent', 'available'),
  ('550e8400-e29b-41d4-a716-446655440000', 'شقة 3.5 غرف مرممة', 'حيفا', 'الكرمل', 5200, '3.5', 'شقة', 'rent', 'available'),
  ('550e8400-e29b-41d4-a716-446655440000', 'شقة 4 غرف قرب المركز', 'الناصرة', 'الحي الشرقي', 950000, '4', 'شقة', 'sale', 'available'),
  ('550e8400-e29b-41d4-a716-446655440000', 'بيت أرضي مع حديقة', 'الناصرة', NULL, 1850000, '5', 'بيت', 'sale', 'reserved');
