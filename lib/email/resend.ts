import { Resend } from 'resend'
import type { LeadInfo, LeadScore } from '@/types/lead'

let resend: Resend | null = null

function getResendClient() {
  if (!resend && process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY)
  }
  return resend
}

export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

interface SendLeadNotificationParams {
  to: string
  companyName: string
  leadInfo: LeadInfo
  score: LeadScore
  summary: string
  suggestedAction: string
  leadId: string
  dashboardUrl: string
}

export async function sendLeadNotification(params: SendLeadNotificationParams) {
  const {
    to,
    companyName,
    leadInfo,
    score,
    summary,
    suggestedAction,
    leadId,
    dashboardUrl,
  } = params

  const budgetLabel =
    leadInfo.budget_text ||
    (leadInfo.budget_min || leadInfo.budget_max
      ? [leadInfo.budget_min, leadInfo.budget_max].filter(Boolean).join(' - ')
      : '')
  const leadUrl = `${dashboardUrl.replace(/\/$/, '')}/dashboard/leads/${leadId}`

  // Everything below comes from the customer's chat or the model, so it is
  // escaped before it goes into the HTML body.
  const safe = {
    companyName: escapeHtml(companyName),
    name: escapeHtml(leadInfo.name),
    phone: escapeHtml(leadInfo.phone),
    city: escapeHtml(leadInfo.city),
    area: escapeHtml(leadInfo.area),
    budget: escapeHtml(budgetLabel),
    rooms: escapeHtml(leadInfo.rooms),
    timeline: escapeHtml(leadInfo.timeline),
    summary: escapeHtml(summary),
    suggestedAction: escapeHtml(suggestedAction),
    leadUrl: escapeHtml(leadUrl),
  }

  const labelEmoji = score.label === 'Hot' ? '🔥' : score.label === 'Warm' ? '⚡' : '❄️'
  const intentText = {
    rent: 'إيجار',
    buy: 'شراء',
    sell: 'بيع',
    invest: 'استثمار',
    unknown: 'غير محدد',
  }[leadInfo.intent || 'unknown']

  const html = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background: white;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      border-bottom: 3px solid #3b82f6;
      padding-bottom: 20px;
      margin-bottom: 20px;
    }
    .label {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 14px;
    }
    .label-hot {
      background-color: #fee2e2;
      color: #dc2626;
    }
    .label-warm {
      background-color: #fef3c7;
      color: #d97706;
    }
    .label-cold {
      background-color: #dbeafe;
      color: #2563eb;
    }
    .info-grid {
      display: grid;
      gap: 15px;
      margin: 20px 0;
    }
    .info-item {
      padding: 10px;
      background: #f9fafb;
      border-radius: 4px;
    }
    .info-label {
      font-weight: bold;
      color: #6b7280;
      font-size: 12px;
      text-transform: uppercase;
    }
    .info-value {
      color: #111827;
      font-size: 16px;
      margin-top: 4px;
    }
    .summary {
      background: #eff6ff;
      border-right: 4px solid #3b82f6;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .action {
      background: #f0fdf4;
      border-right: 4px solid #10b981;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .reasons {
      list-style: none;
      padding: 0;
    }
    .reasons li {
      padding: 8px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .reasons li:last-child {
      border-bottom: none;
    }
    .button {
      display: inline-block;
      background: #3b82f6;
      color: white;
      padding: 12px 24px;
      text-decoration: none;
      border-radius: 6px;
      margin-top: 20px;
      font-weight: bold;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      color: #6b7280;
      font-size: 12px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0; color: #111827;">عميل محتمل جديد ${labelEmoji}</h1>
      <p style="margin: 10px 0 0 0; color: #6b7280;">${safe.companyName}</p>
    </div>

    <div style="margin-bottom: 20px;">
      <span class="label label-${score.label.toLowerCase()}">${score.label} - ${score.score}/100</span>
    </div>

    <div class="info-grid">
      ${leadInfo.name ? `
      <div class="info-item">
        <div class="info-label">الاسم</div>
        <div class="info-value">${safe.name}</div>
      </div>
      ` : ''}
      
      ${leadInfo.phone ? `
      <div class="info-item">
        <div class="info-label">رقم الهاتف</div>
        <div class="info-value" style="direction: ltr; text-align: right;">${safe.phone}</div>
      </div>
      ` : ''}
      
      <div class="info-item">
        <div class="info-label">النية</div>
        <div class="info-value">${intentText}</div>
      </div>
      
      ${leadInfo.city ? `
      <div class="info-item">
        <div class="info-label">المدينة</div>
        <div class="info-value">${safe.city}${safe.area ? ` - ${safe.area}` : ''}</div>
      </div>
      ` : ''}
      
      ${budgetLabel ? `
      <div class="info-item">
        <div class="info-label">الميزانية</div>
        <div class="info-value">${safe.budget}</div>
      </div>
      ` : ''}
      
      ${leadInfo.rooms ? `
      <div class="info-item">
        <div class="info-label">عدد الغرف</div>
        <div class="info-value">${safe.rooms}</div>
      </div>
      ` : ''}
      
      ${leadInfo.timeline ? `
      <div class="info-item">
        <div class="info-label">موعد الدخول</div>
        <div class="info-value">${safe.timeline}</div>
      </div>
      ` : ''}
    </div>

    <div class="summary">
      <h3 style="margin: 0 0 10px 0; color: #1e40af;">الملخص</h3>
      <p style="margin: 0;">${safe.summary}</p>
    </div>

    <div class="action">
      <h3 style="margin: 0 0 10px 0; color: #047857;">الخطوة المقترحة</h3>
      <p style="margin: 0; font-weight: bold;">${safe.suggestedAction}</p>
    </div>

    ${score.reasons.length > 0 ? `
    <div style="margin-top: 20px;">
      <h3 style="color: #374151;">أسباب التقييم</h3>
      <ul class="reasons">
        ${score.reasons.map(reason => `<li>• ${escapeHtml(reason)}</li>`).join('')}
      </ul>
    </div>
    ` : ''}

    <div style="text-align: center;">
      <a href="${safe.leadUrl}" class="button">
        عرض التفاصيل الكاملة
      </a>
    </div>

    <div class="footer">
      <p>هذا إشعار تلقائي من نظام LeadEstate AI</p>
    </div>
  </div>
</body>
</html>
  `

  const text = `
عميل محتمل جديد - ${score.label} (${score.score}/100)

${leadInfo.name ? `الاسم: ${leadInfo.name}` : ''}
${leadInfo.phone ? `الهاتف: ${leadInfo.phone}` : ''}
النية: ${intentText}
${leadInfo.city ? `المدينة: ${leadInfo.city}${leadInfo.area ? ` - ${leadInfo.area}` : ''}` : ''}
${budgetLabel ? `الميزانية: ${budgetLabel}` : ''}
${leadInfo.rooms ? `الغرف: ${leadInfo.rooms}` : ''}
${leadInfo.timeline ? `موعد الدخول: ${leadInfo.timeline}` : ''}

الملخص:
${summary}

الخطوة المقترحة:
${suggestedAction}

أسباب التقييم:
${score.reasons.map(r => `• ${r}`).join('\n')}

عرض التفاصيل: ${leadUrl}
  `

  try {
    const client = getResendClient()
    if (!client) {
      throw new Error('Resend client not configured')
    }
    
    const { data, error } = await client.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'LeadEstate AI <noreply@leadestate.ai>',
      to,
      subject: `عميل ${score.label} جديد من ${companyName} ${labelEmoji}`.replace(/[\r\n]+/g, ' '),
      html,
      text,
    })

    if (error) {
      throw error
    }

    return { success: true, data }
  } catch (error) {
    console.error('Failed to send email:', error)
    return { success: false, error }
  }
}
