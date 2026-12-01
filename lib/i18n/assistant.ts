import type { AssistantLanguage } from '@/types/models'

export const ASSISTANT_LANGUAGES: AssistantLanguage[] = ['ar', 'he', 'en']

export function toAssistantLanguage(value: string | null | undefined): AssistantLanguage {
  return ASSISTANT_LANGUAGES.includes(value as AssistantLanguage) ? (value as AssistantLanguage) : 'ar'
}

export function languageDirection(language: AssistantLanguage): 'rtl' | 'ltr' {
  return language === 'en' ? 'ltr' : 'rtl'
}

export const LANGUAGE_NAMES: Record<AssistantLanguage, string> = {
  ar: 'العربية',
  he: 'עברית',
  en: 'English',
}

interface AssistantStrings {
  askIntent: string
  askCity: string
  askCitySell: string
  askBudgetRent: string
  askBudgetBuy: string
  askBudgetSell: string
  askRooms: string
  askRoomsSell: string
  askTimeline: string
  askTimelineSell: string
  askName: string
  askPhone: string
  done: (companyName: string) => string
}

/** Fixed questions the assistant asks once the key details are in. */
export const ASSISTANT_STRINGS: Record<AssistantLanguage, AssistantStrings> = {
  ar: {
    askIntent: 'هل تبحث عن شراء أم إيجار؟',
    askCity: 'في أي مدينة تبحث؟',
    askCitySell: 'في أي مدينة يقع العقار؟',
    askBudgetRent: 'ما هي الميزانية المتاحة لديك للإيجار؟',
    askBudgetBuy: 'ما هي الميزانية المتاحة لديك للشراء؟',
    askBudgetSell: 'ما هو السعر المطلوب للعقار؟',
    askRooms: 'كم عدد الغرف المطلوبة؟',
    askRoomsSell: 'كم عدد الغرف في العقار؟',
    askTimeline: 'متى تخطط للدخول أو البدء بالبحث الجدي؟',
    askTimelineSell: 'متى تخطط للبيع؟',
    askName: 'ممكن أعرف اسمك حتى نتواصل معك بشكل أفضل؟',
    askPhone: 'أخيراً، ممكن رقم هاتفك حتى يقدر الفريق يتواصل معك؟',
    done: (companyName) =>
      `تمام! تم ترتيب طلبك وإرساله لفريق ${companyName}. سيتواصلون معك قريباً عند توفر خيار مناسب أو لتأكيد التفاصيل. شكراً لك! 🏡`,
  },
  he: {
    askIntent: 'מחפשים לקנות או לשכור?',
    askCity: 'באיזו עיר אתם מחפשים?',
    askCitySell: 'באיזו עיר נמצא הנכס?',
    askBudgetRent: 'מה התקציב החודשי שלכם לשכירות?',
    askBudgetBuy: 'מה התקציב שלכם לרכישה?',
    askBudgetSell: 'מה המחיר המבוקש לנכס?',
    askRooms: 'כמה חדרים אתם צריכים?',
    askRoomsSell: 'כמה חדרים יש בנכס?',
    askTimeline: 'מתי אתם מתכננים להיכנס לנכס?',
    askTimelineSell: 'מתי אתם מתכננים למכור?',
    askName: 'אפשר לדעת מה השם שלכם, כדי שנוכל לחזור אליכם?',
    askPhone: 'ולסיום, אפשר מספר טלפון כדי שהצוות יוכל ליצור איתכם קשר?',
    done: (companyName) =>
      `מעולה! הבקשה שלכם סודרה והועברה לצוות של ${companyName}. הם יחזרו אליכם בקרוב עם אפשרויות מתאימות או לאישור הפרטים. תודה! 🏡`,
  },
  en: {
    askIntent: 'Are you looking to buy or rent?',
    askCity: 'Which city are you looking in?',
    askCitySell: 'Which city is the property in?',
    askBudgetRent: 'What is your monthly budget for rent?',
    askBudgetBuy: 'What is your budget for the purchase?',
    askBudgetSell: 'What is your asking price for the property?',
    askRooms: 'How many rooms do you need?',
    askRoomsSell: 'How many rooms does the property have?',
    askTimeline: 'When are you planning to move in?',
    askTimelineSell: 'When are you planning to sell?',
    askName: 'May I have your name so the team can follow up properly?',
    askPhone: 'Lastly, could you share a phone number so the team can contact you?',
    done: (companyName) =>
      `All set! Your request has been organised and sent to the ${companyName} team. They will contact you soon with suitable options or to confirm the details. Thank you! 🏡`,
  },
}

interface ChatUiStrings {
  subtitle: string
  placeholder: string
  privacyNote: string
  genericError: string
  rateLimited: string
  send: string
}

/** Labels of the public chat page, shown in the office's assistant language. */
export const CHAT_UI_STRINGS: Record<AssistantLanguage, ChatUiStrings> = {
  ar: {
    subtitle: 'مساعد العقارات الذكي',
    placeholder: 'اكتب رسالتك هنا...',
    privacyNote: 'سيتم إرسال طلبك للفريق فقط لمتابعة طلب العقار',
    genericError: 'عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.',
    rateLimited: 'وصلت للحد الأقصى من الرسائل حالياً. يرجى المحاولة لاحقاً، أو انتظار تواصل الفريق معك.',
    send: 'إرسال',
  },
  he: {
    subtitle: 'העוזר החכם לנדל"ן',
    placeholder: 'כתבו את ההודעה שלכם כאן...',
    privacyNote: 'הבקשה שלכם תועבר לצוות רק לצורך טיפול בפנייה',
    genericError: 'מצטערים, אירעה שגיאה. נסו שוב.',
    rateLimited: 'הגעתם למגבלת ההודעות כרגע. נסו שוב מאוחר יותר, או המתינו שהצוות יחזור אליכם.',
    send: 'שליחה',
  },
  en: {
    subtitle: 'Smart real estate assistant',
    placeholder: 'Type your message here...',
    privacyNote: 'Your request is shared with the team only to follow up on your property enquiry',
    genericError: 'Sorry, something went wrong. Please try again.',
    rateLimited: 'You have reached the message limit for now. Please try again later, or wait for the team to contact you.',
    send: 'Send',
  },
}
