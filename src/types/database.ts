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
      attachments: {
        Row: {
          content_type: string | null
          created_at: string | null
          filename: string
          height: number | null
          id: string
          message_id: string
          size: number
          url: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string | null
          filename: string
          height?: number | null
          id?: string
          message_id: string
          size: number
          url: string
          width?: number | null
        }
        Update: {
          content_type?: string | null
          created_at?: string | null
          filename?: string
          height?: number | null
          id?: string
          message_id?: string
          size?: number
          url?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          bitrate: number | null
          created_at: string | null
          id: string
          name: string
          nsfw: boolean | null
          parent_id: string | null
          position: number | null
          server_id: string | null
          topic: string | null
          type: number
          user_limit: number | null
        }
        ComputedFields: never
        Insert: {
          bitrate?: number | null
          created_at?: string | null
          id?: string
          name: string
          nsfw?: boolean | null
          parent_id?: string | null
          position?: number | null
          server_id?: string | null
          topic?: string | null
          type: number
          user_limit?: number | null
        }
        Update: {
          bitrate?: number | null
          created_at?: string | null
          id?: string
          name?: string
          nsfw?: boolean | null
          parent_id?: string | null
          position?: number | null
          server_id?: string | null
          topic?: string | null
          type?: number
          user_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "channels_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channels_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_emojis: {
        Row: {
          animated: boolean | null
          created_at: string | null
          creator_id: string
          id: string
          name: string
          roles: string[] | null
          server_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          animated?: boolean | null
          created_at?: string | null
          creator_id: string
          id?: string
          name: string
          roles?: string[] | null
          server_id: string
          url: string
        }
        Update: {
          animated?: boolean | null
          created_at?: string | null
          creator_id?: string
          id?: string
          name?: string
          roles?: string[] | null
          server_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_emojis_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_emojis_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_channels: {
        Row: {
          created_at: string | null
          icon_url: string | null
          id: string
          name: string | null
          type: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          icon_url?: string | null
          id?: string
          name?: string | null
          type?: number | null
        }
        Update: {
          created_at?: string | null
          icon_url?: string | null
          id?: string
          name?: string | null
          type?: number | null
        }
        Relationships: []
      }
      dm_participants: {
        Row: {
          channel_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          user_id: string
        }
        Update: {
          channel_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_participants_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "dm_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          channel_id: string
          code: string
          created_at: string | null
          expires_at: string | null
          inviter_id: string | null
          max_age: number | null
          max_uses: number | null
          server_id: string
          temporary: boolean | null
          uses: number | null
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          code: string
          created_at?: string | null
          expires_at?: string | null
          inviter_id?: string | null
          max_age?: number | null
          max_uses?: number | null
          server_id: string
          temporary?: boolean | null
          uses?: number | null
        }
        Update: {
          channel_id?: string
          code?: string
          created_at?: string | null
          expires_at?: string | null
          inviter_id?: string | null
          max_age?: number | null
          max_uses?: number | null
          server_id?: string
          temporary?: boolean | null
          uses?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reads: {
        Row: {
          channel_id: string
          last_read_message_id: string | null
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          last_read_message_id?: string | null
          read_at?: string | null
          user_id: string
        }
        Update: {
          channel_id?: string
          last_read_message_id?: string | null
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reads_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reads_last_read_message_id_fkey"
            columns: ["last_read_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          author_id: string
          channel_id: string
          content: string | null
          created_at: string | null
          edited_at: string | null
          id: string
          reference_id: string | null
          type: number | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          channel_id: string
          content?: string | null
          created_at?: string | null
          edited_at?: string | null
          id?: string
          reference_id?: string | null
          type?: number | null
        }
        Update: {
          author_id?: string
          channel_id?: string
          content?: string | null
          created_at?: string | null
          edited_at?: string | null
          id?: string
          reference_id?: string | null
          type?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reference_id_fkey"
            columns: ["reference_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          custom_status: string | null
          display_name: string | null
          id: string
          language: string | null
          status: string | null
          theme: string | null
          updated_at: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          custom_status?: string | null
          display_name?: string | null
          id: string
          language?: string | null
          status?: string | null
          theme?: string | null
          updated_at?: string | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          custom_status?: string | null
          display_name?: string | null
          id?: string
          language?: string | null
          status?: string | null
          theme?: string | null
          updated_at?: string | null
          username?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reactions: {
        Row: {
          created_at: string | null
          emoji: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          emoji: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          color: number | null
          created_at: string | null
          hoist: boolean | null
          id: string
          managed: boolean | null
          mentionable: boolean | null
          name: string
          permissions: number | null
          position: number | null
          server_id: string
        }
        ComputedFields: never
        Insert: {
          color?: number | null
          created_at?: string | null
          hoist?: boolean | null
          id?: string
          managed?: boolean | null
          mentionable?: boolean | null
          name: string
          permissions?: number | null
          position?: number | null
          server_id: string
        }
        Update: {
          color?: number | null
          created_at?: string | null
          hoist?: boolean | null
          id?: string
          managed?: boolean | null
          mentionable?: boolean | null
          name?: string
          permissions?: number | null
          position?: number | null
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_bans: {
        Row: {
          banned_by: string | null
          created_at: string | null
          reason: string | null
          server_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          created_at?: string | null
          reason?: string | null
          server_id: string
          user_id: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string | null
          reason?: string | null
          server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_bans_banned_by_fkey"
            columns: ["banned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_bans_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_bans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      server_members: {
        Row: {
          joined_at: string | null
          nickname: string | null
          roles: string[] | null
          server_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string | null
          nickname?: string | null
          roles?: string[] | null
          server_id: string
          user_id: string
        }
        Update: {
          joined_at?: string | null
          nickname?: string | null
          roles?: string[] | null
          server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_members_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "server_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      servers: {
        Row: {
          banner_url: string | null
          created_at: string | null
          description: string | null
          icon_url: string | null
          id: string
          max_members: number | null
          name: string
          owner_id: string
          updated_at: string | null
          verification_level: number | null
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          created_at?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          max_members?: number | null
          name: string
          owner_id: string
          updated_at?: string | null
          verification_level?: number | null
        }
        Update: {
          banner_url?: string | null
          created_at?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          max_members?: number | null
          name?: string
          owner_id?: string
          updated_at?: string | null
          verification_level?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "servers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          auto_clean_interval: number | null
          cache_limit: number | null
          created_at: string | null
          hardware_acceleration: boolean | null
          keybinds: Json | null
          language: string | null
          notifications: Json | null
          overlay: Json | null
          startup: boolean | null
          theme: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_clean_interval?: number | null
          cache_limit?: number | null
          created_at?: string | null
          hardware_acceleration?: boolean | null
          keybinds?: Json | null
          language?: string | null
          notifications?: Json | null
          overlay?: Json | null
          startup?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auto_clean_interval?: number | null
          cache_limit?: number | null
          created_at?: string | null
          hardware_acceleration?: boolean | null
          keybinds?: Json | null
          language?: string | null
          notifications?: Json | null
          overlay?: Json | null
          startup?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_states: {
        Row: {
          channel_id: string
          deaf: boolean | null
          joined_at: string | null
          mute: boolean | null
          self_deaf: boolean | null
          self_mute: boolean | null
          self_stream: boolean | null
          self_video: boolean | null
          session_id: string
          suppress: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          deaf?: boolean | null
          joined_at?: string | null
          mute?: boolean | null
          self_deaf?: boolean | null
          self_mute?: boolean | null
          self_stream?: boolean | null
          self_video?: boolean | null
          session_id: string
          suppress?: boolean | null
          user_id: string
        }
        Update: {
          channel_id?: string
          deaf?: boolean | null
          joined_at?: string | null
          mute?: boolean | null
          self_deaf?: boolean | null
          self_mute?: boolean | null
          self_stream?: boolean | null
          self_video?: boolean | null
          session_id?: string
          suppress?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_states_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_channel_messages: {
        Args: {
          before_timestamp?: string
          channel_uuid: string
          limit_count?: number
        }
        Returns: {
          attachments: Json
          author_avatar_url: string
          author_display_name: string
          author_id: string
          author_username: string
          channel_id: string
          content: string
          created_at: string
          edited_at: string
          id: string
          reactions: Json
          reference_id: string
          type: number
        }[]
      }
      get_server_members: {
        Args: { server_uuid: string }
        Returns: {
          avatar_url: string
          custom_status: string
          display_name: string
          joined_at: string
          nickname: string
          roles: string[]
          status: string
          user_id: string
          username: string
        }[]
      }
      get_user_dm_channels: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          icon_url: string
          id: string
          last_message_content: string
          last_message_created_at: string
          last_message_id: string
          name: string
          recipient_avatar_url: string
          recipient_display_name: string
          recipient_id: string
          recipient_status: string
          recipient_username: string
          type: number
          unread_count: number
        }[]
      }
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
