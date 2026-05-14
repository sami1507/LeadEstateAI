// Type helpers to work around Supabase type inference issues
// These will be properly typed once Supabase generates types from the schema

export function asAny<T>(value: T): any {
  return value as any
}
