
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      bookings: {
        Row: {
          amount_due: number;
          booking_date: string;
          branch_name: string | null;
          branch_address: string | null;
          branch_phone: string | null;
          created_at: string;
          customer_name: string;
          customer_user_id: string | null;
          id: string;
          method_id: string;
          method_name: string;
          notes: string | null;
          phone: string;
          plan: string;
          reference: string;
          service_id: string;
          service_name: string;
          slot: string;
          status: Database["public"]["Enums"]["booking_status"];
          total_amount: number;
          transaction_id: string | null;
          updated_at: string;
          whatsapp_sent: boolean;
        };
        Insert: {
          amount_due?: number;
          booking_date: string;
          branch_name?: string | null;
          branch_address?: string | null;
          branch_phone?: string | null;
          created_at?: string;
          customer_name: string;
          customer_user_id?: string | null;
          id?: string;
          method_id: string;
          method_name: string;
          notes?: string | null;
          phone: string;
          plan: string;
          reference: string;
          service_id: string;
          service_name: string;
          slot: string;
          status?: Database["public"]["Enums"]["booking_status"];
          total_amount?: number;
          transaction_id?: string | null;
          updated_at?: string;
          whatsapp_sent?: boolean;
        };
        Update: {
          amount_due?: number;
          booking_date?: string;
          branch_name?: string | null;
          branch_address?: string | null;
          branch_phone?: string | null;
          created_at?: string;
          customer_name?: string;
          customer_user_id?: string | null;
          id?: string;
          method_id?: string;
          method_name?: string;
          notes?: string | null;
          phone?: string;
          plan?: string;
          reference?: string;
          service_id?: string;
          service_name?: string;
          slot?: string;
          status?: Database["public"]["Enums"]["booking_status"];
          total_amount?: number;
          transaction_id?: string | null;
          updated_at?: string;
          whatsapp_sent?: boolean;
        };
        Relationships: [];
      };

      bridal_packages: {
        Row: {
          id: string;
          title: string;
          category: string;
          description: string;
          image_url: string;
          price: number;
          discounted_price: number | null;
          included_services: string[];
          duration: string;
          offer_start_date: string | null;
          offer_expiry_date: string | null;
          is_active: boolean;
          is_featured: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          category?: string;
          description?: string;
          image_url?: string;
          price?: number;
          discounted_price?: number | null;
          included_services?: string[];
          duration?: string;
          offer_start_date?: string | null;
          offer_expiry_date?: string | null;
          is_active?: boolean;
          is_featured?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          category?: string;
          description?: string;
          image_url?: string;
          price?: number;
          discounted_price?: number | null;
          included_services?: string[];
          duration?: string;
          offer_start_date?: string | null;
          offer_expiry_date?: string | null;
          is_active?: boolean;
          is_featured?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      salon_events: {
        Row: {
          id: string;
          title: string;
          description: string;
          image_url: string;
          starts_at: string;
          ends_at: string | null;
          location: string;
          is_free: boolean;
          ticket_price: number | null;
          registration_deadline: string | null;
          registration_url: string;
          whatsapp_phone: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string;
          image_url?: string;
          starts_at: string;
          ends_at?: string | null;
          location?: string;
          is_free?: boolean;
          ticket_price?: number | null;
          registration_deadline?: string | null;
          registration_url?: string;
          whatsapp_phone?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          image_url?: string;
          starts_at?: string;
          ends_at?: string | null;
          location?: string;
          is_free?: boolean;
          ticket_price?: number | null;
          registration_deadline?: string | null;
          registration_url?: string;
          whatsapp_phone?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      event_branches: {
        Row: {
          id: string;
          event_id: string;
          branch_id: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          branch_id: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          branch_id?: string;
        };
        Relationships: [];
      };

      salon_settings: {
        Row: {
          id: number;
          settings: Json;
          updated_at: string;
        };
        Insert: {
          id?: number;
          settings?: Json;
          updated_at?: string;
        };
        Update: {
          id?: number;
          settings?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };

      services: {
        Row: {
          id: string;
          category: string;
          category_note: string | null;
          name: string;
          price: string;
          amount: number;
          duration: string;
          image_key: string | null;
          summary: string;
          includes: string[];
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          category: string;
          category_note?: string | null;
          name: string;
          price: string;
          amount: number;
          duration: string;
          image_key?: string | null;
          summary?: string;
          includes?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category?: string;
          category_note?: string | null;
          name?: string;
          price?: string;
          amount?: number;
          duration?: string;
          image_key?: string | null;
          summary?: string;
          includes?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      branches: {
        Row: {
          id: string;
          name: string;
          address: string;
          phone: string;
          phone_href: string | null;
          map_directions: string | null;
          whatsapp: string;
          email: string;
          hours: string;
          map_embed: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          address: string;
          phone: string;
          phone_href?: string | null;
          map_directions?: string | null;
          whatsapp?: string;
          email?: string;
          hours?: string;
          map_embed?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          address?: string;
          phone?: string;
          phone_href?: string | null;
          map_directions?: string | null;
          whatsapp?: string;
          email?: string;
          hours?: string;
          map_embed?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      customers: {
        Row: {
          id: string;
          name: string;
          phone: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          phone: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          phone?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };

      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          title: string;
          message: string;
          type: string;
          booking_id: string | null;
          customer_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_id: string;
          title: string;
          message: string;
          type?: string;
          booking_id?: string | null;
          customer_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          recipient_id?: string;
          title?: string;
          message?: string;
          type?: string;
          booking_id?: string | null;
          customer_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };

    Views: {
      [_ in never]: never;
    };

    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };

    Enums: {
      app_role: "admin" | "staff" | "user";
      booking_status: "pending" | "confirmed" | "cancelled";
    };

    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof DatabaseWithoutInternals,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (
    DefaultSchemaTableNameOrOptions extends {
      schema: keyof DatabaseWithoutInternals;
    }
      ? keyof (
          DatabaseWithoutInternals[
            DefaultSchemaTableNameOrOptions["schema"]
          ]["Tables"] &
            DatabaseWithoutInternals[
              DefaultSchemaTableNameOrOptions["schema"]
            ]["Views"]
        )
      : never
  ) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (
      DatabaseWithoutInternals[
        DefaultSchemaTableNameOrOptions["schema"]
      ]["Tables"] &
        DatabaseWithoutInternals[
          DefaultSchemaTableNameOrOptions["schema"]
        ]["Views"]
    )[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (
        DefaultSchema["Tables"] & DefaultSchema["Views"]
      )
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (
    DefaultSchemaTableNameOrOptions extends {
      schema: keyof DatabaseWithoutInternals;
    }
      ? keyof DatabaseWithoutInternals[
          DefaultSchemaTableNameOrOptions["schema"]
        ]["Tables"]
      : never
  ) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[
      DefaultSchemaTableNameOrOptions["schema"]
    ]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (
    DefaultSchemaTableNameOrOptions extends {
      schema: keyof DatabaseWithoutInternals;
    }
      ? keyof DatabaseWithoutInternals[
          DefaultSchemaTableNameOrOptions["schema"]
        ]["Tables"]
      : never
  ) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[
      DefaultSchemaTableNameOrOptions["schema"]
    ]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (
    DefaultSchemaEnumNameOrOptions extends {
      schema: keyof DatabaseWithoutInternals;
    }
      ? keyof DatabaseWithoutInternals[
          DefaultSchemaEnumNameOrOptions["schema"]
        ]["Enums"]
      : never
  ) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[
      DefaultSchemaEnumNameOrOptions["schema"]
    ]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (
    PublicCompositeTypeNameOrOptions extends {
      schema: keyof DatabaseWithoutInternals;
    }
      ? keyof DatabaseWithoutInternals[
          PublicCompositeTypeNameOrOptions["schema"]
        ]["CompositeTypes"]
      : never
  ) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[
      PublicCompositeTypeNameOrOptions["schema"]
    ]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff", "user"],
      booking_status: ["pending", "confirmed", "cancelled"],
    },
  },
} as const;
