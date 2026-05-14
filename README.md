# LeadEstate AI - مساعد العقارات الذكي

نظام ذكي لإدارة العملاء المحتملين للمكاتب العقارية. يحول كل رسالة من واتساب، إنستغرام، فيسبوك، أو Google Business إلى عميل محتمل منظم ومُقيّم.

## المميزات الرئيسية

- ✅ **محادثة ذكية**: مساعد AI يفهم اللغة الطبيعية ويسأل أسئلة ذكية
- ✅ **تقييم تلقائي**: تصنيف العملاء كـ Hot/Warm/Cold مع أسباب التقييم
- ✅ **استخراج منظم**: استخراج تلقائي للمعلومات (النية، المدينة، الميزانية، الغرف، الموعد، الهاتف)
- ✅ **إشعارات فورية**: إرسال بريد إلكتروني عند وصول عميل Hot
- ✅ **لوحة تحكم احترافية**: عرض وإدارة جميع العملاء المحتملين
- ✅ **عزل كامل للبيانات**: كل شركة لها بيانات منفصلة تماماً (Multi-tenant with RLS)
- ✅ **أمان عالي**: Row Level Security على كل الجداول

## التقنيات المستخدمة

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Server Actions
- **Database**: Supabase PostgreSQL with Row Level Security
- **Authentication**: Supabase Auth
- **AI**: OpenAI API (مع طبقة تجريد للتبديل بين المزودين)
- **Email**: Resend
- **Deployment**: Vercel-ready

## البنية المعمارية

```
/app
  /page.tsx                          # الصفحة الرئيسية
  /chat/[companySlug]/page.tsx       # صفحة المحادثة العامة
  /dashboard/page.tsx                # لوحة التحكم
  /dashboard/leads/[leadId]/page.tsx # تفاصيل العميل
  /login/page.tsx                    # تسجيل الدخول
  /api/chat/route.ts                 # API المحادثة
  /api/chat/history/route.ts         # API تاريخ المحادثة
  /api/leads/[leadId]/status/route.ts # API تحديث حالة العميل

/components
  /chat/                             # مكونات المحادثة
  /dashboard/                        # مكونات لوحة التحكم
  /ui/                               # مكونات UI الأساسية

/lib
  /supabase/                         # Supabase clients
  /ai/                               # AI provider abstraction
  /lead/                             # منطق استخراج وتقييم العملاء
  /email/                            # إرسال الإشعارات
  /auth/                             # التحقق من الصلاحيات

/supabase
  /migrations/                       # SQL migrations
  /seed.sql                          # بيانات تجريبية

/types                               # TypeScript types
```

## الإعداد والتشغيل

### 1. المتطلبات الأساسية

- Node.js 18+ و npm
- حساب Supabase
- حساب OpenAI API
- حساب Resend (للإشعارات)

### 2. إعداد Supabase

1. أنشئ مشروع جديد على [Supabase](https://supabase.com)
2. انسخ `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` و `SUPABASE_SERVICE_ROLE_KEY`
3. نفذ الـ migrations:

```bash
# في Supabase SQL Editor، نفذ الملفات بالترتيب:
# 1. supabase/migrations/20240514000001_initial_schema.sql
# 2. supabase/migrations/20240514000002_rls_policies.sql
# 3. supabase/seed.sql (اختياري - للبيانات التجريبية)
```

### 3. إعداد المتغيرات البيئية

انسخ `.env.example` إلى `.env.local` وأضف القيم:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Resend
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. تثبيت الحزم وتشغيل المشروع

```bash
npm install
npm run dev
```

المشروع سيعمل على `http://localhost:3000`

### 5. إنشاء أول شركة ومستخدم

#### الطريقة 1: استخدام seed.sql (موصى بها للتطوير)

الـ seed.sql يحتوي على شركة تجريبية "Alfa Real Estate" مع 3 عملاء محتملين.

لإنشاء مستخدم وربطه بالشركة:

1. في Supabase Dashboard → Authentication → Users، أنشئ مستخدم جديد
2. انسخ الـ UUID الخاص بالمستخدم
3. في SQL Editor، نفذ:

```sql
INSERT INTO company_members (company_id, user_id, role)
VALUES (
  '550e8400-e29b-41d4-a716-446655440000',  -- ID شركة Alfa من seed.sql
  'YOUR_USER_UUID_HERE',                    -- UUID المستخدم من الخطوة 1
  'owner'
);
```

#### الطريقة 2: إنشاء شركة جديدة يدوياً

```sql
-- 1. إنشاء الشركة
INSERT INTO companies (name, slug, default_language, contact_email, subscription_plan, lead_limit)
VALUES ('Your Company Name', 'your-company-slug', 'ar', 'info@yourcompany.com', 'starter', 300)
RETURNING id;

-- 2. إنشاء إعدادات الشركة
INSERT INTO settings (company_id, opening_hook, notification_email, assistant_language)
VALUES (
  'COMPANY_ID_FROM_STEP_1',
  'أهلاً بك في [اسم شركتك] 👋
بدل ما تضيع وقتك بين إعلانات كثيرة، سأساعدك خلال أقل من دقيقة نرتّب طلبك ونوصله للفريق بالشكل الصحيح.

أول سؤال: هل تبحث عن شراء أم إيجار؟',
  'leads@yourcompany.com',
  'ar'
);

-- 3. إنشاء مستخدم في Supabase Auth ثم ربطه
INSERT INTO company_members (company_id, user_id, role)
VALUES ('COMPANY_ID', 'USER_UUID', 'owner');
```

## الاستخدام

### للعملاء (Public Chat)

1. افتح `/chat/[company-slug]` (مثلاً: `/chat/alfa-real-estate`)
2. ابدأ المحادثة مع المساعد الذكي
3. المساعد سيسأل أسئلة ذكية ويستخرج المعلومات
4. عند اكتمال المعلومات، سيتم إنشاء عميل محتمل وإرسال إشعار للمكتب

### للمكاتب العقارية (Dashboard)

1. سجل الدخول عبر `/login`
2. شاهد جميع العملاء المحتملين في `/dashboard`
3. فلتر حسب Hot/Warm/Cold
4. اضغط على أي عميل لرؤية التفاصيل الكاملة والمحادثة
5. حدّث حالة العميل (جديد، تم التواصل، موعد معاينة، مغلق، غير ملائم)

## الأمان والخصوصية

### Multi-Tenant Security

- كل شركة لها `company_id` فريد
- جميع الجداول تحتوي على `company_id`
- Row Level Security (RLS) مفعّل على كل الجداول
- لا يمكن لأي شركة رؤية بيانات شركة أخرى
- التحقق من الصلاحيات على مستوى الخادم

### حماية البيانات

- لا يتم تخزين مفاتيح API في الـ frontend
- جميع استدعاءات AI تتم من الخادم
- التحقق من المدخلات باستخدام Zod (يمكن إضافته)
- تنظيف المدخلات قبل العرض

## التحكم في التكاليف

- استدعاءات AI محدودة ومحسّنة
- استخدام `gpt-4o-mini` للتوفير
- تخزين المعلومات المستخرجة لتجنب إعادة المعالجة
- حد أقصى للعملاء المحتملين شهرياً حسب الخطة
- يمكن إضافة rate limiting لاحقاً

## الخطط المقترحة

- **Starter**: 300 عميل/شهر - ₪590/شهر + ₪500 إعداد
- **Growth**: 1000 عميل/شهر - ₪990/شهر + ₪900 إعداد
- **Pro**: 3000 عميل/شهر - ₪1,790/شهر + ₪1,500 إعداد
- **WhatsApp Custom**: من ₪2,900/شهر (مستقبلي)

## التطوير المستقبلي

### MVP 1 (الحالي)
- ✅ محادثة عامة
- ✅ استخراج وتقييم العملاء
- ✅ لوحة تحكم
- ✅ إشعارات بريد إلكتروني
- ✅ Multi-tenant security

### MVP 2 (مستقبلي)
- ⏳ تكامل WhatsApp Business API
- ⏳ إدارة العقارات
- ⏳ تقويم المواعيد
- ⏳ تقارير وتحليلات متقدمة
- ⏳ نظام الدفع والاشتراكات
- ⏳ تطبيق موبايل
- ⏳ تذكيرات المتابعة التلقائية

## الاختبار

### اختبار المحادثة العامة

1. افتح `/chat/alfa-real-estate`
2. جرب محادثات مختلفة:
   - عميل جاد: "بدور على شقة 3 غرف في حيفا بحدود 5000 شيكل، بدي أدخل خلال أسبوعين"
   - عميل متوسط: "بدي شقة في الناصرة"
   - عميل غير جدي: "بس بتفرج"

### اختبار لوحة التحكم

1. سجل الدخول
2. شاهد العملاء المحتملين
3. فلتر حسب Hot/Warm/Cold
4. افتح تفاصيل عميل
5. غيّر حالة العميل

## المشاكل الشائعة

### TypeScript Errors

الأخطاء الحالية في IDE طبيعية وستختفي بعد:
1. إعادة تشغيل TypeScript server
2. تشغيل `npm run build` للتحقق من الأخطاء الحقيقية

### Database Connection

تأكد من:
- صحة متغيرات Supabase البيئية
- تنفيذ جميع الـ migrations
- تفعيل RLS policies

### AI API Errors

تأكد من:
- صحة `OPENAI_API_KEY`
- وجود رصيد كافٍ في حساب OpenAI
- الاتصال بالإنترنت

## الدعم والتطوير

للمساعدة أو الاستفسارات:
- راجع الكود المصدري
- تحقق من الـ console logs
- راجع Supabase logs

## الترخيص

هذا المشروع خاص ومملوك. جميع الحقوق محفوظة.

---

**ملاحظة مهمة**: هذا MVP 1 جاهز للاستخدام والتطوير. قبل الإطلاق الإنتاجي:
1. أضف validation شامل (Zod)
2. أضف rate limiting
3. أضف error tracking (Sentry)
4. أضف analytics
5. اختبر الأمان بشكل شامل
6. راجع تكاليف AI
7. أضف نظام الدفع
