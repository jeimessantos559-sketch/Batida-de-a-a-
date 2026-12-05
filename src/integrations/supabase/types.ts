export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      docs: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: NonNullable<Json>
          id: string
          kind: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          kind: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          kind?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261123: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261124: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261124b: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261124c: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261124d: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261124e: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261124f: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261126: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127b: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127c: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127d: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127e: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127f: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261127g: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261130: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261130b: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261130c: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261130d: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261201: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261201b: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261201c: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261202: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261203: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_20261203b: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_backup_antes_reforma: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      docs_history: {
        Row: {
          data: NonNullable<Json>
          id: number
          n_docs: number
          taken_at: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          id?: number
          n_docs: number
          taken_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: number
          n_docs?: number
          taken_at?: string
        }
        Relationships: []
      }
      docs_undo_log: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          id: string | null
          kind: string | null
          saved_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          saved_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          id?: string | null
          kind?: string | null
          saved_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      members: {
        Row: {
          created_at: string | null
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
        }
        Update: {
          created_at?: string | null
          email?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      batida_daily_backup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      is_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      place_order: {
        Args: {
          p_addr?: string
          p_delivery: string
          p_items: Json
          p_method: string
          p_name: string
          p_note?: string
          p_phone: string
        }
        Returns: Json
      }
      public_menu: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
