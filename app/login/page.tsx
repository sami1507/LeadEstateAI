import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Notice } from '@/components/ui/form'
import { SubmitButton } from '@/components/ui/submit-button'
import { MessageSquare } from 'lucide-react'

const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
})

const ERROR_MESSAGES: Record<string, string> = {
  invalid: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  config: 'النظام غير مهيأ بعد. يرجى التواصل مع المسؤول.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string }
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  async function signIn(formData: FormData) {
    'use server'

    const parsed = credentialsSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
    })
    if (!parsed.success) {
      redirect('/login?error=invalid')
    }

    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword(parsed.data)

    if (error) {
      redirect('/login?error=invalid')
    }

    redirect('/dashboard')
  }

  const errorMessage = searchParams.error ? ERROR_MESSAGES[searchParams.error] ?? ERROR_MESSAGES.invalid : null

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center">
              <MessageSquare className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl">LeadEstate AI</CardTitle>
          <CardDescription>تسجيل الدخول إلى لوحة التحكم</CardDescription>
        </CardHeader>
        <CardContent>
          {errorMessage && (
            <Notice variant="error" className="mb-4">
              {errorMessage}
            </Notice>
          )}
          <form action={signIn} className="space-y-4">
            <div>
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                className="text-right"
                placeholder="email@example.com"
              />
            </div>
            <div>
              <Label htmlFor="password">كلمة المرور</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                dir="ltr"
                className="text-right"
                placeholder="••••••••"
              />
            </div>
            <SubmitButton className="w-full">تسجيل الدخول</SubmitButton>
          </form>
          <p className="text-center text-sm text-gray-600 mt-4">
            ملاحظة: يتم إنشاء الحسابات من قبل المسؤول
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
