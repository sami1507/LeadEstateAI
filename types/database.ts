export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string
          name: string
          slug: string
          logo_url: string | null
          default_language: string
          contact_email: string | null
          phone: string | null
          subscription_plan: string
          lead_limit: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          logo_url?: string | null
          default_language?: string
          contact_email?: string | null
          phone?: string | null
          subscription_plan?: string
          lead_limit?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          logo_url?: string | null
          default_language?: string
          contact_email?: string | null
          phone?: string | null
          subscription_plan?: string
          lead_limit?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      company_members: {
        Row: {
          id: string
          company_id: string
          user_id: string
          role: string
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          user_id: string
          role?: string
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          user_id?: string
          role?: string
          created_at?: string
        }
      }
      settings: {
        Row: {
          id: string
          company_id: string
          opening_hook: string | null
          notification_email: string | null
          assistant_language: string
          ask_for_phone: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          company_id: string
          opening_hook?: string | null
          notification_email?: string | null
          assistant_language?: string
          ask_for_phone?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          opening_hook?: string | null
          notification_email?: string | null
          assistant_language?: string
          ask_for_phone?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      leads: {
        Row: {
          id: string
          company_id: string
          name: string | null
          phone: string | null
          email: string | null
          intent: string | null
          city: string | null
          area: string | null
          budget_min: number | null
          budget_max: number | null
          budget_text: string | null
          rooms: string | null
          timeline: string | null
          property_type: string | null
          source: string
          score: number
          label: string
          status: string
          summary: string | null
          suggested_next_action: string | null
          raw_extracted_json: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          company_id: string
          name?: string | null
          phone?: string | null
          email?: string | null
          intent?: string | null
          city?: string | null
          area?: string | null
          budget_min?: number | null
          budget_max?: number | null
          budget_text?: string | null
          rooms?: string | null
          timeline?: string | null
          property_type?: string | null
          source?: string
          score?: number
          label?: string
          status?: string
          summary?: string | null
          suggested_next_action?: string | null
          raw_extracted_json?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          name?: string | null
          phone?: string | null
          email?: string | null
          intent?: string | null
          city?: string | null
          area?: string | null
          budget_min?: number | null
          budget_max?: number | null
          budget_text?: string | null
          rooms?: string | null
          timeline?: string | null
          property_type?: string | null
          source?: string
          score?: number
          label?: string
          status?: string
          summary?: string | null
          suggested_next_action?: string | null
          raw_extracted_json?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      conversations: {
        Row: {
          id: string
          company_id: string
          lead_id: string | null
          session_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          company_id: string
          lead_id?: string | null
          session_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          lead_id?: string | null
          session_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          company_id: string
          conversation_id: string
          role: string
          content: string
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          conversation_id: string
          role: string
          content: string
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          conversation_id?: string
          role?: string
          content?: string
          metadata?: Json | null
          created_at?: string
        }
      }
      lead_score_reasons: {
        Row: {
          id: string
          company_id: string
          lead_id: string
          reason: string
          weight: number | null
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          lead_id: string
          reason: string
          weight?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          lead_id?: string
          reason?: string
          weight?: number | null
          created_at?: string
        }
      }
      notification_logs: {
        Row: {
          id: string
          company_id: string
          lead_id: string
          channel: string
          recipient: string | null
          status: string
          error_message: string | null
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          lead_id: string
          channel: string
          recipient?: string | null
          status: string
          error_message?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          lead_id?: string
          channel?: string
          recipient?: string | null
          status?: string
          error_message?: string | null
          created_at?: string
        }
      }
      properties: {
        Row: {
          id: string
          company_id: string
          title: string
          city: string | null
          area: string | null
          price: number | null
          rooms: string | null
          property_type: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          title: string
          city?: string | null
          area?: string | null
          price?: number | null
          rooms?: string | null
          property_type?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          title?: string
          city?: string | null
          area?: string | null
          price?: number | null
          rooms?: string | null
          property_type?: string | null
          status?: string
          created_at?: string
        }
      }
      appointments: {
        Row: {
          id: string
          company_id: string
          lead_id: string
          scheduled_at: string | null
          status: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          lead_id: string
          scheduled_at?: string | null
          status?: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          lead_id?: string
          scheduled_at?: string | null
          status?: string
          notes?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
