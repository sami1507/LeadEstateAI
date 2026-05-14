import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageSquare, TrendingUp, Shield, Zap, Users, BarChart } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold">LeadEstate AI</h1>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost">لوحة التحكم</Button>
            </Link>
            <Link href="/dashboard">
              <Button>تسجيل الدخول</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="container mx-auto px-4 py-20 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl font-bold mb-6 text-gray-900">
              مساعد العقارات الذكي
              <br />
              <span className="text-primary">لا تفقد أي عميل محتمل</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              حوّل كل رسالة من واتساب، إنستغرام، فيسبوك، أو Google Business إلى عميل محتمل منظم ومُقيّم.
              <br />
              وفر وقت فريقك وركز على العملاء الجادين فقط.
            </p>
            <div className="flex gap-4 justify-center">
              <Link href="/chat/alfa-real-estate">
                <Button size="lg" className="text-lg px-8">
                  جرب المساعد الآن
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="text-lg px-8">
                  عرض لوحة التحكم
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-center mb-12">لماذا LeadEstate AI؟</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <TrendingUp className="h-12 w-12 text-primary mb-4" />
                <CardTitle>تقييم ذكي للعملاء</CardTitle>
                <CardDescription>
                  يقيّم كل عميل تلقائياً كـ Hot/Warm/Cold حسب جديته، ويعطيك أسباب التقييم والخطوة المقترحة
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <MessageSquare className="h-12 w-12 text-primary mb-4" />
                <CardTitle>محادثة طبيعية</CardTitle>
                <CardDescription>
                  ليس روبوت عادي - يفهم اللغة الطبيعية، يسأل أسئلة ذكية، ولا يكرر ما قاله العميل
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Shield className="h-12 w-12 text-primary mb-4" />
                <CardTitle>أمان وخصوصية</CardTitle>
                <CardDescription>
                  بيانات كل مكتب معزولة تماماً. لا أحد يرى عملاءك غيرك. حماية كاملة لمعلومات العملاء
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Zap className="h-12 w-12 text-primary mb-4" />
                <CardTitle>توفير الوقت</CardTitle>
                <CardDescription>
                  بدل قراءة عشرات الرسائل المشوشة، تحصل على ملخص واضح لكل عميل مع كل التفاصيل المهمة
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Users className="h-12 w-12 text-primary mb-4" />
                <CardTitle>إشعارات فورية</CardTitle>
                <CardDescription>
                  عند وصول عميل Hot، تصلك رسالة بريد إلكتروني فوراً مع كل التفاصيل والخطوة المقترحة
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <BarChart className="h-12 w-12 text-primary mb-4" />
                <CardTitle>لوحة تحكم احترافية</CardTitle>
                <CardDescription>
                  شاهد كل العملاء المحتملين، فلترهم حسب الجدية، تابع حالتهم، واطلع على المحادثات الكاملة
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        <section className="bg-primary text-primary-foreground py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-6">كيف يعمل؟</h2>
            <div className="max-w-3xl mx-auto space-y-6 text-right">
              <div className="bg-white/10 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-2">1. شارك رابط المحادثة</h3>
                <p>
                  كل مكتب يحصل على رابط خاص (مثلاً: /chat/your-office). شاركه في واتساب، إنستغرام، إعلانات، أو QR Code
                </p>
              </div>
              <div className="bg-white/10 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-2">2. المساعد يرتب الطلب</h3>
                <p>
                  العميل يكتب طلبه بلغة طبيعية. المساعد يسأل أسئلة ذكية ويستخرج: النية، المدينة، الميزانية، الغرف، الموعد، رقم الهاتف
                </p>
              </div>
              <div className="bg-white/10 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-2">3. تقييم وإشعار فوري</h3>
                <p>
                  النظام يقيّم العميل، يكتب ملخص، ويرسل لك إشعار بريد إلكتروني مع كل التفاصيل والخطوة المقترحة
                </p>
              </div>
              <div className="bg-white/10 rounded-lg p-6">
                <h3 className="text-xl font-bold mb-2">4. تابع من لوحة التحكم</h3>
                <p>
                  شاهد كل العملاء، رتبهم حسب Hot/Warm/Cold، حدّث حالتهم، واطلع على المحادثات الكاملة
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16 text-center">
          <h2 className="text-3xl font-bold mb-6">جاهز للبدء؟</h2>
          <p className="text-xl text-gray-600 mb-8">
            جرب المساعد الآن أو تواصل معنا لإعداد مكتبك
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/chat/alfa-real-estate">
              <Button size="lg" className="text-lg px-8">
                جرب المساعد الآن
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t bg-gray-50 py-8">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>© 2024 LeadEstate AI - مساعد العقارات الذكي</p>
          <p className="text-sm mt-2">نظام ذكي لإدارة العملاء المحتملين للمكاتب العقارية</p>
        </div>
      </footer>
    </div>
  )
}
