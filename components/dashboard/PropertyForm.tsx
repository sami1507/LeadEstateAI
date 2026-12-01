import { LISTING_TYPE_LABELS, PROPERTY_STATUS_LABELS } from '@/lib/labels'
import { Input, Label, Select, Textarea, FieldHint } from '@/components/ui/form'
import { SubmitButton } from '@/components/ui/submit-button'
import type { Property } from '@/types/models'

interface PropertyFormProps {
  action: (formData: FormData) => Promise<void>
  property?: Property
  currency: string
  submitLabel: string
}

export function PropertyForm({ action, property, currency, submitLabel }: PropertyFormProps) {
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {property && <input type="hidden" name="propertyId" value={property.id} />}

      <div className="sm:col-span-2">
        <Label htmlFor="title">عنوان العقار</Label>
        <Input
          id="title"
          name="title"
          required
          minLength={2}
          maxLength={150}
          defaultValue={property?.title ?? ''}
          placeholder="مثال: شقة 3 غرف مع شرفة في وادي النسناس"
        />
      </div>

      <div>
        <Label htmlFor="listing_type">نوع العرض</Label>
        <Select id="listing_type" name="listing_type" defaultValue={property?.listing_type ?? 'sale'}>
          {Object.entries(LISTING_TYPE_LABELS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="property_type">نوع العقار</Label>
        <Input
          id="property_type"
          name="property_type"
          maxLength={60}
          defaultValue={property?.property_type ?? ''}
          placeholder="شقة، بيت، محل، أرض..."
        />
      </div>

      <div>
        <Label htmlFor="city">المدينة</Label>
        <Input id="city" name="city" maxLength={80} defaultValue={property?.city ?? ''} />
      </div>

      <div>
        <Label htmlFor="area">المنطقة / الحي</Label>
        <Input id="area" name="area" maxLength={80} defaultValue={property?.area ?? ''} />
      </div>

      <div>
        <Label htmlFor="rooms">عدد الغرف</Label>
        <Input id="rooms" name="rooms" maxLength={20} inputMode="decimal" dir="ltr" className="text-right" defaultValue={property?.rooms ?? ''} />
      </div>

      <div>
        <Label htmlFor="price">السعر ({currency})</Label>
        <Input
          id="price"
          name="price"
          inputMode="numeric"
          pattern="[0-9,\s]*"
          dir="ltr"
          className="text-right"
          defaultValue={property?.price ?? ''}
        />
        <FieldHint>للإيجار: السعر الشهري.</FieldHint>
      </div>

      <div>
        <Label htmlFor="status">الحالة</Label>
        <Select id="status" name="status" defaultValue={property?.status ?? 'available'}>
          {Object.entries(PROPERTY_STATUS_LABELS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Select>
      </div>

      <div className="sm:col-span-2">
        <Label htmlFor="description">وصف (اختياري)</Label>
        <Textarea
          id="description"
          name="description"
          maxLength={2000}
          defaultValue={property?.description ?? ''}
          placeholder="الطابق، المساحة، موقف السيارة، حالة العقار..."
        />
      </div>

      <div className="sm:col-span-2">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  )
}
