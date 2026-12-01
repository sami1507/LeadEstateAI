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
          timezone: string
          currency: string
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
          timezone?: string
          currency?: string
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
          timezone?: string
          currency?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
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
        Relationships: [
          {
            foreignKeyName: 'company_members_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: 'settings_company_id_fkey'
            columns: ['company_id']
            isOneToOne: true
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
        ]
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
          notes: string | null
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
          notes?: string | null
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
          notes?: string | null
          raw_extracted_json?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'leads_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: 'conversations_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'conversations_lead_id_fkey'
            columns: ['lead_id']
            isOneToOne: false
            referencedRelation: 'leads'
            referencedColumns: ['id']
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: 'messages_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'messages_conversation_id_fkey'
            columns: ['conversation_id']
            isOneToOne: false
            referencedRelation: 'conversations'
            referencedColumns: ['id']
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: 'lead_score_reasons_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'lead_score_reasons_lead_id_fkey'
            columns: ['lead_id']
            isOneToOne: false
            referencedRelation: 'leads'
            referencedColumns: ['id']
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: 'notification_logs_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notification_logs_lead_id_fkey'
            columns: ['lead_id']
            isOneToOne: false
            referencedRelation: 'leads'
            referencedColumns: ['id']
          },
        ]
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
          listing_type: string
          description: string | null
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
          listing_type?: string
          description?: string | null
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
          listing_type?: string
          description?: string | null
          status?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'properties_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: 'appointments_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'appointments_lead_id_fkey'
            columns: ['lead_id']
            isOneToOne: false
            referencedRelation: 'leads'
            referencedColumns: ['id']
          },
        ]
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
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
