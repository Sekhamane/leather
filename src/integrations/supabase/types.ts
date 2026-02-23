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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          created_at: string
          details: string
          entity_id: string
          entity_type: string
          id: string
          performed_by: string
          performed_by_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details: string
          entity_id: string
          entity_type: string
          id?: string
          performed_by: string
          performed_by_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: string
          entity_id?: string
          entity_type?: string
          id?: string
          performed_by?: string
          performed_by_id?: string | null
        }
        Relationships: []
      }
      daily_reports: {
        Row: {
          admin_comment: string | null
          approved_by: string | null
          confirmed_by: string | null
          created_at: string
          date: string
          employee_id: string
          employee_name: string
          id: string
          issues: string | null
          materials_used: Json
          order_number: string | null
          product_type: string
          quantity_completed: number
          receipt_number: string | null
          reject_comment: string | null
          status: Database["public"]["Enums"]["report_status"]
          supervisor_comment: string | null
          task_worked_on: string
          total_progress: number
          verified_by: string | null
          work_type: Database["public"]["Enums"]["work_type"]
        }
        Insert: {
          admin_comment?: string | null
          approved_by?: string | null
          confirmed_by?: string | null
          created_at?: string
          date: string
          employee_id: string
          employee_name: string
          id?: string
          issues?: string | null
          materials_used?: Json
          order_number?: string | null
          product_type: string
          quantity_completed?: number
          receipt_number?: string | null
          reject_comment?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          supervisor_comment?: string | null
          task_worked_on: string
          total_progress?: number
          verified_by?: string | null
          work_type: Database["public"]["Enums"]["work_type"]
        }
        Update: {
          admin_comment?: string | null
          approved_by?: string | null
          confirmed_by?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          employee_name?: string
          id?: string
          issues?: string | null
          materials_used?: Json
          order_number?: string | null
          product_type?: string
          quantity_completed?: number
          receipt_number?: string | null
          reject_comment?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          supervisor_comment?: string | null
          task_worked_on?: string
          total_progress?: number
          verified_by?: string | null
          work_type?: Database["public"]["Enums"]["work_type"]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_plans: {
        Row: {
          accepted_at: string | null
          approved_by: string | null
          assigned_by: string | null
          created_at: string
          deadline: string
          decline_reason: string | null
          employee_id: string
          employee_name: string
          id: string
          materials_required: Json
          order_number: string | null
          product_type: string
          receipt_number: string | null
          status: Database["public"]["Enums"]["plan_status"]
          target_quantity: number
          task_description: string
          updated_at: string
          week_start: string
          work_type: Database["public"]["Enums"]["work_type"]
        }
        Insert: {
          accepted_at?: string | null
          approved_by?: string | null
          assigned_by?: string | null
          created_at?: string
          deadline: string
          decline_reason?: string | null
          employee_id: string
          employee_name: string
          id?: string
          materials_required?: Json
          order_number?: string | null
          product_type: string
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["plan_status"]
          target_quantity: number
          task_description: string
          updated_at?: string
          week_start: string
          work_type: Database["public"]["Enums"]["work_type"]
        }
        Update: {
          accepted_at?: string | null
          approved_by?: string | null
          assigned_by?: string | null
          created_at?: string
          deadline?: string
          decline_reason?: string | null
          employee_id?: string
          employee_name?: string
          id?: string
          materials_required?: Json
          order_number?: string | null
          product_type?: string
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["plan_status"]
          target_quantity?: number
          task_description?: string
          updated_at?: string
          week_start?: string
          work_type?: Database["public"]["Enums"]["work_type"]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "employee" | "supervisor"
      plan_status:
        | "pending"
        | "approved"
        | "declined"
        | "assigned"
        | "accepted"
        | "in_progress"
        | "completed"
      report_status:
        | "pending"
        | "approved"
        | "rejected"
        | "flagged"
        | "supervisor_confirmed"
        | "admin_approved"
        | "closed"
      work_type: "repair" | "custom_order" | "stock"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "employee", "supervisor"],
      plan_status: [
        "pending",
        "approved",
        "declined",
        "assigned",
        "accepted",
        "in_progress",
        "completed",
      ],
      report_status: [
        "pending",
        "approved",
        "rejected",
        "flagged",
        "supervisor_confirmed",
        "admin_approved",
        "closed",
      ],
      work_type: ["repair", "custom_order", "stock"],
    },
  },
} as const
