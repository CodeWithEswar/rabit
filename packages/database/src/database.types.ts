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
      achievement_progress: {
        Row: {
          achievement_key: string
          current_value: number
          target_value: number
          updated_at: string
          user_id: string
        }
        Insert: {
          achievement_key: string
          current_value?: number
          target_value: number
          updated_at?: string
          user_id: string
        }
        Update: {
          achievement_key?: string
          current_value?: number
          target_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      article_highlights: {
        Row: {
          anchor: Json
          anchor_version: number
          annotation: string
          article_key: string
          article_revision: string | null
          category_key: string
          created_at: string
          heading_key: string | null
          id: string
          linked_note_id: string | null
          selected_text: string
          updated_at: string
          user_id: string
        }
        Insert: {
          anchor: Json
          anchor_version?: number
          annotation?: string
          article_key: string
          article_revision?: string | null
          category_key?: string
          created_at?: string
          heading_key?: string | null
          id?: string
          linked_note_id?: string | null
          selected_text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          anchor?: Json
          anchor_version?: number
          annotation?: string
          article_key?: string
          article_revision?: string | null
          category_key?: string
          created_at?: string
          heading_key?: string | null
          id?: string
          linked_note_id?: string | null
          selected_text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "highlights_linked_note_fk"
            columns: ["linked_note_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      bookmarks: {
        Row: {
          created_at: string
          href: string
          id: string
          subject_key: string | null
          subtitle: string
          tags: string[]
          target_key: string
          target_type: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          href: string
          id?: string
          subject_key?: string | null
          subtitle?: string
          tags?: string[]
          target_key: string
          target_type: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          href?: string
          id?: string
          subject_key?: string | null
          subtitle?: string
          tags?: string[]
          target_key?: string
          target_type?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      collection_items: {
        Row: {
          collection_id: string
          created_at: string
          href: string
          id: string
          item_key: string
          item_type: string
          sort_order: number
          subtitle: string
          title: string
          user_id: string
        }
        Insert: {
          collection_id: string
          created_at?: string
          href: string
          id?: string
          item_key: string
          item_type: string
          sort_order?: number
          subtitle?: string
          title: string
          user_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          href?: string
          id?: string
          item_key?: string
          item_type?: string
          sort_order?: number
          subtitle?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_col_fk"
            columns: ["collection_id", "user_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      collections: {
        Row: {
          archived_at: string | null
          color_key: string
          created_at: string
          deleted_at: string | null
          description: string
          icon_key: string
          id: string
          is_favorite: boolean
          is_pinned: boolean
          name: string
          revision: number
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          color_key?: string
          created_at?: string
          deleted_at?: string | null
          description?: string
          icon_key?: string
          id?: string
          is_favorite?: boolean
          is_pinned?: boolean
          name: string
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          color_key?: string
          created_at?: string
          deleted_at?: string | null
          description?: string
          icon_key?: string
          id?: string
          is_favorite?: boolean
          is_pinned?: boolean
          name?: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      knowledge_links: {
        Row: {
          created_at: string
          id: string
          source_id: string
          source_type: string
          target_id: string
          target_label: string
          target_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          source_id: string
          source_type: string
          target_id: string
          target_label?: string
          target_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          source_id?: string
          source_type?: string
          target_id?: string
          target_label?: string
          target_type?: string
          user_id?: string
        }
        Relationships: []
      }
      learning_activity_days: {
        Row: {
          activity_date: string
          qualifying_event_type: string
          recorded_at: string
          source_resource_id: string | null
          timezone: string
          user_id: string
        }
        Insert: {
          activity_date: string
          qualifying_event_type: string
          recorded_at?: string
          source_resource_id?: string | null
          timezone?: string
          user_id: string
        }
        Update: {
          activity_date?: string
          qualifying_event_type?: string
          recorded_at?: string
          source_resource_id?: string | null
          timezone?: string
          user_id?: string
        }
        Relationships: []
      }
      learning_progress: {
        Row: {
          article_key: string
          completed_at: string | null
          last_reviewed_at: string | null
          started_at: string | null
          status: string
          subject_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          article_key: string
          completed_at?: string | null
          last_reviewed_at?: string | null
          started_at?: string | null
          status?: string
          subject_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          article_key?: string
          completed_at?: string | null
          last_reviewed_at?: string | null
          started_at?: string | null
          status?: string
          subject_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mcp_appearance_policies: {
        Row: {
          allow_delete: boolean
          allow_font_changes: boolean
          allow_theme_creation: boolean
          allow_workspace_changes: boolean
          client_id: string
          created_at: string
          policy_mode: string
          revision: number
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_delete?: boolean
          allow_font_changes?: boolean
          allow_theme_creation?: boolean
          allow_workspace_changes?: boolean
          client_id: string
          created_at?: string
          policy_mode?: string
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_delete?: boolean
          allow_font_changes?: boolean
          allow_theme_creation?: boolean
          allow_workspace_changes?: boolean
          client_id?: string
          created_at?: string
          policy_mode?: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      note_revisions: {
        Row: {
          body_markdown: string
          change_summary: string
          created_at: string
          id: string
          note_id: string
          revision: number
          source: string
          tags: string[]
          title: string
          user_id: string
        }
        Insert: {
          body_markdown: string
          change_summary?: string
          created_at?: string
          id?: string
          note_id: string
          revision: number
          source?: string
          tags?: string[]
          title: string
          user_id: string
        }
        Update: {
          body_markdown?: string
          change_summary?: string
          created_at?: string
          id?: string
          note_id?: string
          revision?: number
          source?: string
          tags?: string[]
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "note_revisions_note_fk"
            columns: ["note_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      notebook_folders: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          notebook_id: string
          parent_folder_id: string | null
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          notebook_id: string
          parent_folder_id?: string | null
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          notebook_id?: string
          parent_folder_id?: string | null
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notebook_folders_nb_fk"
            columns: ["notebook_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notebooks"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "notebook_folders_parent_fk"
            columns: ["parent_folder_id", "notebook_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notebook_folders"
            referencedColumns: ["id", "notebook_id", "user_id"]
          },
        ]
      }
      notebooks: {
        Row: {
          archived_at: string | null
          color_key: string
          created_at: string
          deleted_at: string | null
          description: string
          icon_key: string
          id: string
          is_favorite: boolean
          name: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          color_key?: string
          created_at?: string
          deleted_at?: string | null
          description?: string
          icon_key?: string
          id?: string
          is_favorite?: boolean
          name: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          color_key?: string
          created_at?: string
          deleted_at?: string | null
          description?: string
          icon_key?: string
          id?: string
          is_favorite?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          archived_at: string | null
          body_markdown: string
          created_at: string
          deleted_at: string | null
          folder_id: string | null
          id: string
          is_favorite: boolean
          notebook_id: string | null
          revision: number
          search_vector: unknown
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          body_markdown?: string
          created_at?: string
          deleted_at?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean
          notebook_id?: string | null
          revision?: number
          search_vector?: unknown
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          body_markdown?: string
          created_at?: string
          deleted_at?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean
          notebook_id?: string | null
          revision?: number
          search_vector?: unknown
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_folder_fk"
            columns: ["folder_id", "notebook_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notebook_folders"
            referencedColumns: ["id", "notebook_id", "user_id"]
          },
          {
            foreignKeyName: "notes_nb_fk"
            columns: ["notebook_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notebooks"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_created_at: string | null
          avatar_public_id: string
          avatar_seed: string | null
          avatar_version: number | null
          bio: string | null
          created_at: string
          display_name: string
          experience: string | null
          id: string
          updated_at: string
          username: string | null
        }
        Insert: {
          avatar_created_at?: string | null
          avatar_public_id?: string
          avatar_seed?: string | null
          avatar_version?: number | null
          bio?: string | null
          created_at?: string
          display_name?: string
          experience?: string | null
          id: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_created_at?: string | null
          avatar_public_id?: string
          avatar_seed?: string | null
          avatar_version?: number | null
          bio?: string | null
          created_at?: string
          display_name?: string
          experience?: string | null
          id?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      reading_history: {
        Row: {
          article_key: string
          first_visited_at: string
          heading_key: string | null
          id: string
          last_visited_at: string
          scroll_ratio: number
          status: string
          user_id: string
          visit_count: number
        }
        Insert: {
          article_key: string
          first_visited_at?: string
          heading_key?: string | null
          id?: string
          last_visited_at?: string
          scroll_ratio?: number
          status?: string
          user_id: string
          visit_count?: number
        }
        Update: {
          article_key?: string
          first_visited_at?: string
          heading_key?: string | null
          id?: string
          last_visited_at?: string
          scroll_ratio?: number
          status?: string
          user_id?: string
          visit_count?: number
        }
        Relationships: []
      }
      revision_items: {
        Row: {
          article_key: string
          created_at: string
          due_at: string
          ease_step: number
          id: string
          interval_days: number
          last_rating: string | null
          last_reviewed_at: string | null
          repetitions: number
          subject_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          article_key: string
          created_at?: string
          due_at?: string
          ease_step?: number
          id?: string
          interval_days?: number
          last_rating?: string | null
          last_reviewed_at?: string | null
          repetitions?: number
          subject_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          article_key?: string
          created_at?: string
          due_at?: string
          ease_step?: number
          id?: string
          interval_days?: number
          last_rating?: string | null
          last_reviewed_at?: string | null
          repetitions?: number
          subject_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      revision_reviews: {
        Row: {
          id: string
          next_interval_days: number
          notes: string
          occurrence_key: string
          previous_interval_days: number
          rating: string
          reviewed_at: string
          revision_item_id: string
          user_id: string
        }
        Insert: {
          id?: string
          next_interval_days: number
          notes?: string
          occurrence_key: string
          previous_interval_days: number
          rating: string
          reviewed_at?: string
          revision_item_id: string
          user_id: string
        }
        Update: {
          id?: string
          next_interval_days?: number
          notes?: string
          occurrence_key?: string
          previous_interval_days?: number
          rating?: string
          reviewed_at?: string
          revision_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revision_reviews_revision_item_id_fkey"
            columns: ["revision_item_id"]
            isOneToOne: false
            referencedRelation: "revision_items"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_notifications: {
        Row: {
          delivered_at: string
          event_type: string
          id: string
          payload: Json
          presented_at: string | null
          transaction_id: string
          user_id: string
          viewed_at: string | null
        }
        Insert: {
          delivered_at?: string
          event_type: string
          id?: string
          payload?: Json
          presented_at?: string | null
          transaction_id: string
          user_id: string
          viewed_at?: string | null
        }
        Update: {
          delivered_at?: string
          event_type?: string
          id?: string
          payload?: Json
          presented_at?: string | null
          transaction_id?: string
          user_id?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_notifications_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "xp_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      study_session_intervals: {
        Row: {
          duration_seconds: number
          ended_at: string | null
          id: string
          session_id: string
          started_at: string
          user_id: string
        }
        Insert: {
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          session_id: string
          started_at: string
          user_id: string
        }
        Update: {
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          session_id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_session_intervals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "study_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          active_duration_seconds: number
          article_key: string | null
          break_minutes: number | null
          created_at: string
          ended_at: string | null
          id: string
          is_manual_override: boolean
          last_resumed_at: string | null
          note_id: string | null
          preset_minutes: number | null
          reflection: string
          session_type: string
          started_at: string
          status: string
          subject_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active_duration_seconds?: number
          article_key?: string | null
          break_minutes?: number | null
          created_at?: string
          ended_at?: string | null
          id?: string
          is_manual_override?: boolean
          last_resumed_at?: string | null
          note_id?: string | null
          preset_minutes?: number | null
          reflection?: string
          session_type?: string
          started_at?: string
          status?: string
          subject_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active_duration_seconds?: number
          article_key?: string | null
          break_minutes?: number | null
          created_at?: string
          ended_at?: string | null
          id?: string
          is_manual_override?: boolean
          last_resumed_at?: string | null
          note_id?: string | null
          preset_minutes?: number | null
          reflection?: string
          session_type?: string
          started_at?: string
          status?: string
          subject_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_note_fk"
            columns: ["note_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      study_tasks: {
        Row: {
          article_key: string | null
          completed_at: string | null
          created_at: string
          description: string
          estimated_minutes: number | null
          id: string
          note_id: string | null
          planned_date: string
          priority: string
          scheduled_at: string | null
          status: string
          subject_key: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          article_key?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string
          estimated_minutes?: number | null
          id?: string
          note_id?: string | null
          planned_date: string
          priority?: string
          scheduled_at?: string | null
          status?: string
          subject_key?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          article_key?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string
          estimated_minutes?: number | null
          id?: string
          note_id?: string | null
          planned_date?: string
          priority?: string
          scheduled_at?: string | null
          status?: string
          subject_key?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_tasks_note_fk"
            columns: ["note_id", "user_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      theme_change_proposals: {
        Row: {
          applied_at: string | null
          approved_at: string | null
          base_revision: number
          candidate_configuration: Json
          candidate_preferences: Json | null
          change_digest: string
          changes: Json
          client_id: string
          client_name: string
          created_at: string
          expires_at: string
          grant_id: string | null
          id: string
          idempotency_key: string | null
          operation: string
          rejected_at: string | null
          status: string
          target_theme_id: string | null
          user_id: string
          validation_result: Json
        }
        Insert: {
          applied_at?: string | null
          approved_at?: string | null
          base_revision: number
          candidate_configuration: Json
          candidate_preferences?: Json | null
          change_digest: string
          changes: Json
          client_id: string
          client_name?: string
          created_at?: string
          expires_at: string
          grant_id?: string | null
          id?: string
          idempotency_key?: string | null
          operation: string
          rejected_at?: string | null
          status?: string
          target_theme_id?: string | null
          user_id: string
          validation_result: Json
        }
        Update: {
          applied_at?: string | null
          approved_at?: string | null
          base_revision?: number
          candidate_configuration?: Json
          candidate_preferences?: Json | null
          change_digest?: string
          changes?: Json
          client_id?: string
          client_name?: string
          created_at?: string
          expires_at?: string
          grant_id?: string | null
          id?: string
          idempotency_key?: string | null
          operation?: string
          rejected_at?: string | null
          status?: string
          target_theme_id?: string | null
          user_id?: string
          validation_result?: Json
        }
        Relationships: []
      }
      theme_revisions: {
        Row: {
          actor_user_id: string | null
          change_summary: string
          configuration: Json
          connection_id: string | null
          created_at: string
          id: string
          parent_revision: number | null
          revision: number
          source: string
          target_key: string
          theme_id: string | null
          user_id: string
        }
        Insert: {
          actor_user_id?: string | null
          change_summary?: string
          configuration: Json
          connection_id?: string | null
          created_at?: string
          id?: string
          parent_revision?: number | null
          revision: number
          source: string
          target_key: string
          theme_id?: string | null
          user_id: string
        }
        Update: {
          actor_user_id?: string | null
          change_summary?: string
          configuration?: Json
          connection_id?: string | null
          created_at?: string
          id?: string
          parent_revision?: number | null
          revision?: number
          source?: string
          target_key?: string
          theme_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "theme_revisions_theme_fk"
            columns: ["theme_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_themes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_key: string
          achievement_version: number
          id: string
          is_showcased: boolean
          rarity: string
          showcase_order: number | null
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_key: string
          achievement_version?: number
          id?: string
          is_showcased?: boolean
          rarity?: string
          showcase_order?: number | null
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_key?: string
          achievement_version?: number
          id?: string
          is_showcased?: boolean
          rarity?: string
          showcase_order?: number | null
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_appearance_preferences: {
        Row: {
          active_custom_theme_id: string | null
          appearance_mode: string
          builtin_theme_key: string | null
          code_font_key: string | null
          density: string
          interface_font_key: string | null
          reading_font_key: string | null
          revision: number
          system_dark_theme_key: string
          system_light_theme_key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active_custom_theme_id?: string | null
          appearance_mode?: string
          builtin_theme_key?: string | null
          code_font_key?: string | null
          density?: string
          interface_font_key?: string | null
          reading_font_key?: string | null
          revision?: number
          system_dark_theme_key?: string
          system_light_theme_key?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active_custom_theme_id?: string | null
          appearance_mode?: string
          builtin_theme_key?: string | null
          code_font_key?: string | null
          density?: string
          interface_font_key?: string | null
          reading_font_key?: string | null
          revision?: number
          system_dark_theme_key?: string
          system_light_theme_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_appearance_custom_theme_fk"
            columns: ["active_custom_theme_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_themes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      user_interests: {
        Row: {
          created_at: string
          subject_key: string
          user_id: string
        }
        Insert: {
          created_at?: string
          subject_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          subject_key?: string
          user_id?: string
        }
        Relationships: []
      }
      user_learning_goals: {
        Row: {
          created_at: string
          goal_key: string
          user_id: string
        }
        Insert: {
          created_at?: string
          goal_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          goal_key?: string
          user_id?: string
        }
        Relationships: []
      }
      user_mcp_preferences: {
        Row: {
          default_activity_days: number
          json_expanded_depth: number
          json_indent: number
          response_presentation: string
          revision: number
          store_local_history: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          default_activity_days?: number
          json_expanded_depth?: number
          json_indent?: number
          response_presentation?: string
          revision?: number
          store_local_history?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          default_activity_days?: number
          json_expanded_depth?: number
          json_indent?: number
          response_presentation?: string
          revision?: number
          store_local_history?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_milestone_completions: {
        Row: {
          completed_at: string
          id: string
          milestone_key: string
          roadmap_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          id?: string
          milestone_key: string
          roadmap_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          milestone_key?: string
          roadmap_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_objectives: {
        Row: {
          completed_at: string | null
          created_at: string
          current_count: number
          description: string
          expires_at: string
          href: string
          id: string
          objective_key: string
          period: string
          period_key: string
          status: string
          target_count: number
          title: string
          updated_at: string
          user_id: string
          xp_reward: number
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_count?: number
          description?: string
          expires_at: string
          href?: string
          id?: string
          objective_key: string
          period: string
          period_key: string
          status?: string
          target_count?: number
          title: string
          updated_at?: string
          user_id: string
          xp_reward?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_count?: number
          description?: string
          expires_at?: string
          href?: string
          id?: string
          objective_key?: string
          period?: string
          period_key?: string
          status?: string
          target_count?: number
          title?: string
          updated_at?: string
          user_id?: string
          xp_reward?: number
        }
        Relationships: []
      }
      user_onboarding: {
        Row: {
          completed_at: string | null
          completed_steps: string[]
          created_at: string
          current_step: string
          skipped_steps: string[]
          updated_at: string
          user_id: string
          workflow_version: number
        }
        Insert: {
          completed_at?: string | null
          completed_steps?: string[]
          created_at?: string
          current_step?: string
          skipped_steps?: string[]
          updated_at?: string
          user_id: string
          workflow_version?: number
        }
        Update: {
          completed_at?: string | null
          completed_steps?: string[]
          created_at?: string
          current_step?: string
          skipped_steps?: string[]
          updated_at?: string
          user_id?: string
          workflow_version?: number
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string
          daily_study_minutes: number | null
          locale: string
          preferences_version: number
          timezone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          daily_study_minutes?: number | null
          locale?: string
          preferences_version?: number
          timezone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          daily_study_minutes?: number | null
          locale?: string
          preferences_version?: number
          timezone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_progression: {
        Row: {
          created_at: string
          current_level: number
          current_rank_key: string
          leaderboard_joined_at: string | null
          motion_preference: string
          progression_version: number
          public_profile_enabled: boolean
          public_show_level: boolean
          public_show_rank: boolean
          public_show_roadmaps: boolean
          public_show_streaks: boolean
          revision: number
          total_xp: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_level?: number
          current_rank_key?: string
          leaderboard_joined_at?: string | null
          motion_preference?: string
          progression_version?: number
          public_profile_enabled?: boolean
          public_show_level?: boolean
          public_show_rank?: boolean
          public_show_roadmaps?: boolean
          public_show_streaks?: boolean
          revision?: number
          total_xp?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_level?: number
          current_rank_key?: string
          leaderboard_joined_at?: string | null
          motion_preference?: string
          progression_version?: number
          public_profile_enabled?: boolean
          public_show_level?: boolean
          public_show_rank?: boolean
          public_show_roadmaps?: boolean
          public_show_streaks?: boolean
          revision?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roadmap_enrollments: {
        Row: {
          completed_at: string | null
          enrolled_at: string
          paused_at: string | null
          roadmap_id: string
          roadmap_version: number
          status: string
          target_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          enrolled_at?: string
          paused_at?: string | null
          roadmap_id: string
          roadmap_version?: number
          status?: string
          target_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          enrolled_at?: string
          paused_at?: string | null
          roadmap_id?: string
          roadmap_version?: number
          status?: string
          target_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          current_streak: number
          last_qualifying_date: string | null
          longest_streak: number
          rest_days: number[]
          total_active_days: number
          updated_at: string
          user_id: string
        }
        Insert: {
          current_streak?: number
          last_qualifying_date?: string | null
          longest_streak?: number
          rest_days?: number[]
          total_active_days?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_qualifying_date?: string | null
          longest_streak?: number
          rest_days?: number[]
          total_active_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_theme_favorites: {
        Row: {
          builtin_theme_key: string | null
          created_at: string
          custom_theme_id: string | null
          id: string
          theme_kind: string
          user_id: string
        }
        Insert: {
          builtin_theme_key?: string | null
          created_at?: string
          custom_theme_id?: string | null
          id?: string
          theme_kind: string
          user_id: string
        }
        Update: {
          builtin_theme_key?: string | null
          created_at?: string
          custom_theme_id?: string | null
          id?: string
          theme_kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_theme_favorites_custom_theme_fk"
            columns: ["custom_theme_id", "user_id"]
            isOneToOne: false
            referencedRelation: "user_themes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      user_themes: {
        Row: {
          base_theme: string
          configuration: Json
          created_at: string
          id: string
          name: string
          revision: number
          schema_version: number
          updated_at: string
          user_id: string
        }
        Insert: {
          base_theme: string
          configuration: Json
          created_at?: string
          id?: string
          name: string
          revision?: number
          schema_version?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          base_theme?: string
          configuration?: Json
          created_at?: string
          id?: string
          name?: string
          revision?: number
          schema_version?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workspace_mutation_proposals: {
        Row: {
          client_id: string
          client_name: string
          created_at: string
          expected_revision: number | null
          expires_at: string
          grant_id: string | null
          id: string
          operation: string
          payload: Json
          resolved_at: string | null
          resource_id: string
          resource_type: string
          status: string
          summary: string
          user_id: string
        }
        Insert: {
          client_id: string
          client_name?: string
          created_at?: string
          expected_revision?: number | null
          expires_at: string
          grant_id?: string | null
          id?: string
          operation: string
          payload?: Json
          resolved_at?: string | null
          resource_id: string
          resource_type: string
          status?: string
          summary?: string
          user_id: string
        }
        Update: {
          client_id?: string
          client_name?: string
          created_at?: string
          expected_revision?: number | null
          expires_at?: string
          grant_id?: string | null
          id?: string
          operation?: string
          payload?: Json
          resolved_at?: string | null
          resource_id?: string
          resource_type?: string
          status?: string
          summary?: string
          user_id?: string
        }
        Relationships: []
      }
      workspace_preferences: {
        Row: {
          editor_mode: string
          local_drafts_enabled: boolean
          pause_reading_history: boolean
          updated_at: string
          user_id: string
          weekly_study_target_minutes: number | null
        }
        Insert: {
          editor_mode?: string
          local_drafts_enabled?: boolean
          pause_reading_history?: boolean
          updated_at?: string
          user_id: string
          weekly_study_target_minutes?: number | null
        }
        Update: {
          editor_mode?: string
          local_drafts_enabled?: boolean
          pause_reading_history?: boolean
          updated_at?: string
          user_id?: string
          weekly_study_target_minutes?: number | null
        }
        Relationships: []
      }
      xp_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          idempotency_key: string
          metadata: Json
          reason: string
          reward_rule_key: string
          reward_rule_version: number
          source_event_id: string | null
          source_resource_id: string | null
          source_type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          idempotency_key: string
          metadata?: Json
          reason?: string
          reward_rule_key: string
          reward_rule_version?: number
          source_event_id?: string | null
          source_resource_id?: string | null
          source_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          idempotency_key?: string
          metadata?: Json
          reason?: string
          reward_rule_key?: string
          reward_rule_version?: number
          source_event_id?: string | null
          source_resource_id?: string | null
          source_type?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      leaderboard_set_participation: {
        Args: { p_joined: boolean }
        Returns: boolean
      }
      service_leaderboard_history: {
        Args: { p_period: string; p_viewer: string }
        Returns: Json
      }
      service_leaderboard_read: {
        Args: {
          p_archive?: string
          p_category: string
          p_page: number
          p_period: string
          p_query: string
          p_version?: string
          p_viewer?: string
        }
        Returns: Json
      }
      complete_onboarding: {
        Args: {
          p_bio?: string
          p_completed_steps?: string[]
          p_daily_study_minutes?: number
          p_display_name: string
          p_experience?: string
          p_goals?: string[]
          p_interests?: string[]
          p_skipped_steps?: string[]
          p_username: string
        }
        Returns: string
      }
      progression_dismiss_objective: {
        Args: { p_objective_id: string }
        Returns: boolean
      }
      progression_mark_rewards_seen: {
        Args: { p_ids: string[] }
        Returns: number
      }
      progression_set_achievement_showcase: {
        Args: { p_keys: string[] }
        Returns: number
      }
      progression_update_preferences: {
        Args: {
          p_motion_preference?: string
          p_public_profile_enabled?: boolean
          p_public_show_level?: boolean
          p_public_show_rank?: boolean
          p_public_show_roadmaps?: boolean
          p_public_show_streaks?: boolean
        }
        Returns: {
          created_at: string
          current_level: number
          current_rank_key: string
          motion_preference: string
          progression_version: number
          public_profile_enabled: boolean
          public_show_level: boolean
          public_show_rank: boolean
          public_show_roadmaps: boolean
          public_show_streaks: boolean
          revision: number
          total_xp: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "user_progression"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      service_check_or_consume_verification_grant: {
        Args: {
          p_operation_digest?: string
          p_purpose: string
          p_require_aal2?: boolean
          p_session_id: string
          p_single_use?: boolean
          p_user_id: string
        }
        Returns: {
          assurance_level: string
          consumed_at: string
          expires_at: string
          grant_id: string
          verified_at: string
        }[]
      }
      service_check_rate_limit: {
        Args: {
          p_bucket_key: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: {
          allowed: boolean
          remaining: number
          retry_after_seconds: number
        }[]
      }
      service_check_username_available: {
        Args: { p_candidate: string; p_exclude_user_id?: string }
        Returns: boolean
      }
      service_consume_mcp_approval: {
        Args: {
          p_approval_id: string
          p_client_id: string
          p_input_digest: string
          p_operation_name: string
          p_user_id: string
        }
        Returns: boolean
      }
      service_get_last_verification: {
        Args: { p_session_id: string; p_user_id: string }
        Returns: {
          expires_at: string
          purpose: string
          verified_at: string
        }[]
      }
      service_get_mcp_activity_detail: {
        Args: { p_event_id: string; p_user_id: string }
        Returns: {
          auth_outcome: string
          capability_name: string
          capability_type: string
          client_id: string
          client_name: string
          duration_ms: number
          error_code: string
          grant_id: string
          id: string
          occurred_at: string
          outcome: string
          request_id: string
          transport: string
        }[]
      }
      service_get_mcp_grant: {
        Args: { p_client_id: string; p_user_id: string }
        Returns: {
          authorized_at: string
          grant_id: string
          granted_scopes: string[]
          revoked_at: string
        }[]
      }
      service_get_mcp_grant_detail: {
        Args: { p_grant_id: string; p_user_id: string }
        Returns: {
          authorization_id: string
          authorized_at: string
          client_id: string
          client_name: string
          error_count: number
          granted_scopes: string[]
          id: string
          last_activity_at: string
          request_count: number
          revoked_at: string
        }[]
      }
      service_get_mcp_usage_summary: {
        Args: { p_days?: number; p_user_id: string }
        Returns: Json
      }
      service_get_session_metadata: {
        Args: { p_session_id: string; p_user_id: string }
        Returns: {
          aal: string
          created_at: string
          not_after: string
          refreshed_at: string
          session_id: string
          updated_at: string
          user_agent: string
        }[]
      }
      service_issue_verification_grant: {
        Args: {
          p_assurance_level?: string
          p_operation_digest?: string
          p_purpose: string
          p_session_id: string
          p_ttl_seconds?: number
          p_user_id: string
        }
        Returns: {
          expires_at: string
          grant_id: string
          verified_at: string
        }[]
      }
      service_list_mcp_grants: {
        Args: { p_user_id: string }
        Returns: {
          authorization_id: string
          authorized_at: string
          client_id: string
          client_name: string
          granted_scopes: string[]
          id: string
          last_activity_at: string
          request_count: number
          revoked_at: string
        }[]
      }
      service_list_security_events: {
        Args: { p_limit?: number; p_user_id: string }
        Returns: {
          event_type: string
          id: string
          metadata: Json
          occurred_at: string
          outcome: string
          request_id: string
        }[]
      }
      service_query_mcp_activity: {
        Args: {
          p_capability?: string
          p_client_id?: string
          p_days?: number
          p_limit?: number
          p_offset?: number
          p_outcome?: string
          p_search?: string
          p_user_id: string
        }
        Returns: {
          auth_outcome: string
          capability_name: string
          capability_type: string
          client_id: string
          client_name: string
          duration_ms: number
          error_code: string
          grant_id: string
          id: string
          occurred_at: string
          outcome: string
          request_id: string
          total_count: number
          transport: string
        }[]
      }
      service_reconcile_user_progression: {
        Args: { p_user_id: string }
        Returns: {
          ledger_total_xp: number
          projected_level: number
          projected_rank_key: string
          repaired: boolean
        }[]
      }
      service_record_mcp_request_event: {
        Args: {
          p_auth_outcome?: string
          p_capability_name?: string
          p_capability_type?: string
          p_client_id?: string
          p_client_name?: string
          p_duration_ms?: number
          p_error_code?: string
          p_grant_id?: string
          p_outcome?: string
          p_request_id?: string
          p_transport?: string
          p_user_id: string
        }
        Returns: string
      }
      service_record_security_event: {
        Args: {
          p_event_type: string
          p_metadata?: Json
          p_outcome: string
          p_request_id?: string
          p_user_id: string
        }
        Returns: string
      }
      service_record_xp_reward: {
        Args: {
          p_amount: number
          p_badge_key?: string
          p_idempotency_key: string
          p_metadata?: Json
          p_notif_kind?: string
          p_notif_subtitle?: string
          p_notif_title?: string
          p_rarity?: string
          p_reason: string
          p_rule_key: string
          p_source_resource_id: string
          p_source_type: string
          p_user_id: string
        }
        Returns: {
          applied: boolean
          new_level: number
          new_rank_key: string
          new_total_xp: number
          previous_level: number
          previous_rank_key: string
          previous_total_xp: number
          transaction_id: string
        }[]
      }
      service_revoke_all_mcp_grants: {
        Args: { p_user_id: string }
        Returns: number
      }
      service_revoke_mcp_grant: {
        Args: { p_grant_id: string; p_user_id: string }
        Returns: boolean
      }
      service_revoke_session_grants: {
        Args: { p_scope?: string; p_session_id: string; p_user_id: string }
        Returns: number
      }
      service_upsert_mcp_grant: {
        Args: {
          p_authorization_id: string
          p_client_id: string
          p_client_name: string
          p_scopes: string[]
          p_user_id: string
        }
        Returns: string
      }
      workspace_restore_note_revision: {
        Args: { p_note_id: string; p_revision_id: string }
        Returns: {
          id: string
          revision: number
          updated_at: string
        }[]
      }
      workspace_save_note: {
        Args: {
          p_body_markdown: string
          p_change_summary?: string
          p_expected_revision: number
          p_links?: Json
          p_note_id: string
          p_source?: string
          p_tags?: string[]
          p_title: string
        }
        Returns: {
          id: string
          revision: number
          updated_at: string
        }[]
      }
      workspace_search_private: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          excerpt: string
          href: string
          rank: number
          resource_id: string
          resource_type: string
          subtitle: string
          title: string
        }[]
      }
      workspace_transition_study_session: {
        Args: {
          p_action: string
          p_override_duration_seconds?: number
          p_reflection?: string
          p_session_id: string
        }
        Returns: {
          active_duration_seconds: number
          article_key: string | null
          break_minutes: number | null
          created_at: string
          ended_at: string | null
          id: string
          is_manual_override: boolean
          last_resumed_at: string | null
          note_id: string | null
          preset_minutes: number | null
          reflection: string
          session_type: string
          started_at: string
          status: string
          subject_key: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "study_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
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
