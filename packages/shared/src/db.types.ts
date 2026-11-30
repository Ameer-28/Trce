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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      batch_items: {
        Row: {
          added_at: string
          batch_id: string
          garment_id: string
        }
        Insert: {
          added_at?: string
          batch_id: string
          garment_id: string
        }
        Update: {
          added_at?: string
          batch_id?: string
          garment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "batch_items_garment_id_fkey"
            columns: ["garment_id"]
            isOneToOne: true
            referencedRelation: "garments"
            referencedColumns: ["id"]
          },
        ]
      }
      batches: {
        Row: {
          created_at: string
          created_by: string | null
          drop_point_id: string
          handed_over_at: string | null
          id: string
          recipient_name: string | null
          route: Database["public"]["Enums"]["route_type"]
          sealed_at: string | null
          status: Database["public"]["Enums"]["batch_status"]
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          drop_point_id: string
          handed_over_at?: string | null
          id?: string
          recipient_name?: string | null
          route: Database["public"]["Enums"]["route_type"]
          sealed_at?: string | null
          status?: Database["public"]["Enums"]["batch_status"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          drop_point_id?: string
          handed_over_at?: string | null
          id?: string
          recipient_name?: string | null
          route?: Database["public"]["Enums"]["route_type"]
          sealed_at?: string | null
          status?: Database["public"]["Enums"]["batch_status"]
        }
        Relationships: [
          {
            foreignKeyName: "batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "batches_drop_point_id_fkey"
            columns: ["drop_point_id"]
            isOneToOne: false
            referencedRelation: "drop_points"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_partners: {
        Row: {
          created_at: string
          description: string
          dpp_registered_count: number
          founded_city: string
          id: string
          mono_material_percentage: number
          name: string
          primary_fiber_class: Database["public"]["Enums"]["fiber_class"]
          sample_garment_codes: string[]
          slug: string
          tagline: string
          take_back_rate: number
          updated_at: string
          verified_partner: boolean
        }
        Insert: {
          created_at?: string
          description: string
          dpp_registered_count?: number
          founded_city: string
          id?: string
          mono_material_percentage?: number
          name: string
          primary_fiber_class?: Database["public"]["Enums"]["fiber_class"]
          sample_garment_codes?: string[]
          slug: string
          tagline: string
          take_back_rate?: number
          updated_at?: string
          verified_partner?: boolean
        }
        Update: {
          created_at?: string
          description?: string
          dpp_registered_count?: number
          founded_city?: string
          id?: string
          mono_material_percentage?: number
          name?: string
          primary_fiber_class?: Database["public"]["Enums"]["fiber_class"]
          sample_garment_codes?: string[]
          slug?: string
          tagline?: string
          take_back_rate?: number
          updated_at?: string
          verified_partner?: boolean
        }
        Relationships: []
      }
      custody_events: {
        Row: {
          actor_id: string | null
          batch_id: string | null
          created_at: string
          drop_point_id: string | null
          event_type: Database["public"]["Enums"]["custody_event_type"]
          from_owner_id: string | null
          garment_id: string
          id: number
          metadata: Json
          to_owner_id: string | null
        }
        Insert: {
          actor_id?: string | null
          batch_id?: string | null
          created_at?: string
          drop_point_id?: string | null
          event_type: Database["public"]["Enums"]["custody_event_type"]
          from_owner_id?: string | null
          garment_id: string
          id?: never
          metadata?: Json
          to_owner_id?: string | null
        }
        Update: {
          actor_id?: string | null
          batch_id?: string | null
          created_at?: string
          drop_point_id?: string | null
          event_type?: Database["public"]["Enums"]["custody_event_type"]
          from_owner_id?: string | null
          garment_id?: string
          id?: never
          metadata?: Json
          to_owner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custody_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_drop_point_id_fkey"
            columns: ["drop_point_id"]
            isOneToOne: false
            referencedRelation: "drop_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_from_owner_id_fkey"
            columns: ["from_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_garment_id_fkey"
            columns: ["garment_id"]
            isOneToOne: false
            referencedRelation: "garments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_to_owner_id_fkey"
            columns: ["to_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_points: {
        Row: {
          accepted_routes: Database["public"]["Enums"]["route_type"][]
          address: string | null
          city: string
          contact: string | null
          created_at: string
          id: string
          is_active: boolean
          is_verified: boolean
          latitude: number
          longitude: number
          name: string
          opening_hours: string | null
          operator_id: string | null
          type: Database["public"]["Enums"]["drop_point_type"]
          updated_at: string
        }
        Insert: {
          accepted_routes: Database["public"]["Enums"]["route_type"][]
          address?: string | null
          city: string
          contact?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_verified?: boolean
          latitude: number
          longitude: number
          name: string
          opening_hours?: string | null
          operator_id?: string | null
          type: Database["public"]["Enums"]["drop_point_type"]
          updated_at?: string
        }
        Update: {
          accepted_routes?: Database["public"]["Enums"]["route_type"][]
          address?: string | null
          city?: string
          contact?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_verified?: boolean
          latitude?: number
          longitude?: number
          name?: string
          opening_hours?: string | null
          operator_id?: string | null
          type?: Database["public"]["Enums"]["drop_point_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_points_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_requests: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          message: string | null
          requester_id: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["request_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          message?: string | null
          requester_id: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["request_status"]
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          message?: string | null
          requester_id?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["request_status"]
        }
        Relationships: [
          {
            foreignKeyName: "exchange_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garment_fibers: {
        Row: {
          fiber_type: Database["public"]["Enums"]["fiber_type"]
          garment_id: string
          percentage: number
        }
        Insert: {
          fiber_type: Database["public"]["Enums"]["fiber_type"]
          garment_id: string
          percentage: number
        }
        Update: {
          fiber_type?: Database["public"]["Enums"]["fiber_type"]
          garment_id?: string
          percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "garment_fibers_garment_id_fkey"
            columns: ["garment_id"]
            isOneToOne: false
            referencedRelation: "garments"
            referencedColumns: ["id"]
          },
        ]
      }
      garments: {
        Row: {
          category: Database["public"]["Enums"]["garment_category"]
          color: string | null
          composition_source: Database["public"]["Enums"]["composition_source"]
          condition: Database["public"]["Enums"]["garment_condition"]
          created_at: string
          deleted_at: string | null
          fiber_class: Database["public"]["Enums"]["fiber_class"]
          id: string
          label_photo_path: string | null
          name: string
          note: string | null
          owner_id: string
          photo_path: string | null
          public_code: string
          size: string | null
          status: Database["public"]["Enums"]["garment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          category: Database["public"]["Enums"]["garment_category"]
          color?: string | null
          composition_source: Database["public"]["Enums"]["composition_source"]
          condition: Database["public"]["Enums"]["garment_condition"]
          created_at?: string
          deleted_at?: string | null
          fiber_class: Database["public"]["Enums"]["fiber_class"]
          id?: string
          label_photo_path?: string | null
          name: string
          note?: string | null
          owner_id: string
          photo_path?: string | null
          public_code: string
          size?: string | null
          status?: Database["public"]["Enums"]["garment_status"]
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["garment_category"]
          color?: string | null
          composition_source?: Database["public"]["Enums"]["composition_source"]
          condition?: Database["public"]["Enums"]["garment_condition"]
          created_at?: string
          deleted_at?: string | null
          fiber_class?: Database["public"]["Enums"]["fiber_class"]
          id?: string
          label_photo_path?: string | null
          name?: string
          note?: string | null
          owner_id?: string
          photo_path?: string | null
          public_code?: string
          size?: string | null
          status?: Database["public"]["Enums"]["garment_status"]
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "garments_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garments_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_intents: {
        Row: {
          attempts: number
          created_at: string
          drop_point_id: string
          expires_at: string
          garment_id: string
          id: string
          owner_id: string
          token_hash: string
          used_at: string | null
        }
        Insert: {
          attempts?: number
          created_at?: string
          drop_point_id: string
          expires_at: string
          garment_id: string
          id?: string
          owner_id: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          drop_point_id?: string
          expires_at?: string
          garment_id?: string
          id?: string
          owner_id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "handover_intents_drop_point_id_fkey"
            columns: ["drop_point_id"]
            isOneToOne: false
            referencedRelation: "drop_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "handover_intents_garment_id_fkey"
            columns: ["garment_id"]
            isOneToOne: false
            referencedRelation: "garments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "handover_intents_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          city: string
          created_at: string
          description: string | null
          garment_id: string
          id: string
          owner_id: string
          status: Database["public"]["Enums"]["listing_status"]
          type: Database["public"]["Enums"]["listing_type"]
          updated_at: string
        }
        Insert: {
          city: string
          created_at?: string
          description?: string | null
          garment_id: string
          id?: string
          owner_id: string
          status?: Database["public"]["Enums"]["listing_status"]
          type: Database["public"]["Enums"]["listing_type"]
          updated_at?: string
        }
        Update: {
          city?: string
          created_at?: string
          description?: string | null
          garment_id?: string
          id?: string
          owner_id?: string
          status?: Database["public"]["Enums"]["listing_status"]
          type?: Database["public"]["Enums"]["listing_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_garment_id_fkey"
            columns: ["garment_id"]
            isOneToOne: false
            referencedRelation: "garments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string | null
          created_at: string
          display_name: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          display_name: string
          id: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          display_name?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      fn_accept_request: {
        Args: { p_actor: string; p_request_id: string }
        Returns: Json
      }
      fn_cancel_listing: {
        Args: { p_actor: string; p_listing_id: string }
        Returns: undefined
      }
      fn_complete_transfer: {
        Args: { p_actor: string; p_request_id: string }
        Returns: {
          category: Database["public"]["Enums"]["garment_category"]
          color: string | null
          composition_source: Database["public"]["Enums"]["composition_source"]
          condition: Database["public"]["Enums"]["garment_condition"]
          created_at: string
          deleted_at: string | null
          fiber_class: Database["public"]["Enums"]["fiber_class"]
          id: string
          label_photo_path: string | null
          name: string
          note: string | null
          owner_id: string
          photo_path: string | null
          public_code: string
          size: string | null
          status: Database["public"]["Enums"]["garment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "garments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_create_garment: {
        Args: { p_owner: string; p_payload: Json }
        Returns: {
          category: Database["public"]["Enums"]["garment_category"]
          color: string | null
          composition_source: Database["public"]["Enums"]["composition_source"]
          condition: Database["public"]["Enums"]["garment_condition"]
          created_at: string
          deleted_at: string | null
          fiber_class: Database["public"]["Enums"]["fiber_class"]
          id: string
          label_photo_path: string | null
          name: string
          note: string | null
          owner_id: string
          photo_path: string | null
          public_code: string
          size: string | null
          status: Database["public"]["Enums"]["garment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "garments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_drop_off: {
        Args: {
          p_collector: string
          p_drop_point_id: string
          p_garment_id: string
          p_route: Database["public"]["Enums"]["route_type"]
          p_verified?: Json
        }
        Returns: Json
      }
      fn_expire_reservations: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          expired_count: number
          skipped_count: number
        }[]
      }
      fn_nearby_drop_points: {
        Args: {
          p_city?: string
          p_latitude: number
          p_limit?: number
          p_longitude: number
          p_radius_km?: number
          p_route?: Database["public"]["Enums"]["route_type"]
        }
        Returns: {
          accepted_routes: Database["public"]["Enums"]["route_type"][]
          address: string
          city: string
          contact: string
          created_at: string
          distance_km: number
          id: string
          is_active: boolean
          is_verified: boolean
          latitude: number
          longitude: number
          name: string
          opening_hours: string
          type: Database["public"]["Enums"]["drop_point_type"]
          updated_at: string
        }[]
      }
    }
    Enums: {
      batch_status: "open" | "sealed" | "handed_over"
      composition_source: "label" | "estimated" | "unknown"
      custody_event_type:
        | "created"
        | "composition_updated"
        | "composition_verified"
        | "listed"
        | "listing_cancelled"
        | "transferred"
        | "handover_initiated"
        | "dropped_off"
        | "batched"
        | "batch_handed_over"
      drop_point_type:
        | "drop_box"
        | "bank_sampah"
        | "community"
        | "repair_workshop"
        | "thrift_partner"
        | "recycler"
      fiber_class:
        | "cellulose_pure"
        | "synthetic_pure"
        | "other_pure"
        | "blend"
        | "unknown"
      fiber_type:
        | "cotton"
        | "linen"
        | "viscose"
        | "polyester"
        | "nylon"
        | "acrylic"
        | "wool"
        | "elastane"
        | "other"
      garment_category: "top" | "bottom" | "dress" | "outerwear" | "other"
      garment_condition: "wearable" | "repairable" | "not_wearable"
      garment_status:
        | "active"
        | "listed"
        | "reserved"
        | "at_drop_point"
        | "handed_over"
      listing_status: "open" | "reserved" | "completed" | "cancelled"
      listing_type: "swap" | "donate"
      request_status:
        | "pending"
        | "accepted"
        | "declined"
        | "cancelled"
        | "completed"
      route_type:
        | "reuse"
        | "repair"
        | "recycle_cellulose"
        | "recycle_synthetic"
        | "downcycle_blend"
        | "manual_sort"
      user_role: "consumer" | "collector" | "admin"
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
    Enums: {
      batch_status: ["open", "sealed", "handed_over"],
      composition_source: ["label", "estimated", "unknown"],
      custody_event_type: [
        "created",
        "composition_updated",
        "composition_verified",
        "listed",
        "listing_cancelled",
        "transferred",
        "handover_initiated",
        "dropped_off",
        "batched",
        "batch_handed_over",
      ],
      drop_point_type: [
        "drop_box",
        "bank_sampah",
        "community",
        "repair_workshop",
        "thrift_partner",
        "recycler",
      ],
      fiber_class: [
        "cellulose_pure",
        "synthetic_pure",
        "other_pure",
        "blend",
        "unknown",
      ],
      fiber_type: [
        "cotton",
        "linen",
        "viscose",
        "polyester",
        "nylon",
        "acrylic",
        "wool",
        "elastane",
        "other",
      ],
      garment_category: ["top", "bottom", "dress", "outerwear", "other"],
      garment_condition: ["wearable", "repairable", "not_wearable"],
      garment_status: [
        "active",
        "listed",
        "reserved",
        "at_drop_point",
        "handed_over",
      ],
      listing_status: ["open", "reserved", "completed", "cancelled"],
      listing_type: ["swap", "donate"],
      request_status: [
        "pending",
        "accepted",
        "declined",
        "cancelled",
        "completed",
      ],
      route_type: [
        "reuse",
        "repair",
        "recycle_cellulose",
        "recycle_synthetic",
        "downcycle_blend",
        "manual_sort",
      ],
      user_role: ["consumer", "collector", "admin"],
    },
  },
} as const
