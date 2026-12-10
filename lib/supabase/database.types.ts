export type AppRole = "developer" | "superadmin" | "admin";

export type AppPermission =
  | "cms.read"
  | "cms.write"
  | "cms.publish"
  | "cms.delete"
  | "media.read"
  | "media.write"
  | "media.delete"
  | "users.read"
  | "users.write"
  | "roles.manage";

export type CmsStatus = "draft" | "published" | "archived";

export type CommentStatus = "pending" | "approved" | "rejected";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: number;
          user_id: string;
          role: AppRole;
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          role: AppRole;
          granted_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          role?: AppRole;
          granted_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          id: number;
          role: AppRole;
          permission: AppPermission;
        };
        Insert: {
          id?: number;
          role: AppRole;
          permission: AppPermission;
        };
        Update: {
          id?: number;
          role?: AppRole;
          permission?: AppPermission;
        };
        Relationships: [];
      };
      media_assets: {
        Row: {
          id: string;
          bucket: string;
          path: string;
          filename: string;
          mime_type: string | null;
          size_bytes: number | null;
          width: number | null;
          height: number | null;
          alt: string | null;
          folder: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          bucket?: string;
          path: string;
          filename: string;
          mime_type?: string | null;
          size_bytes?: number | null;
          width?: number | null;
          height?: number | null;
          alt?: string | null;
          folder?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          bucket?: string;
          path?: string;
          filename?: string;
          mime_type?: string | null;
          size_bytes?: number | null;
          width?: number | null;
          height?: number | null;
          alt?: string | null;
          folder?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      cms_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cms_entries: {
        Row: {
          id: string;
          type: string;
          slug: string;
          title: string;
          status: CmsStatus;
          excerpt: string | null;
          body: Json;
          metadata: Json;
          cover_media_id: string | null;
          category_id: string | null;
          published_at: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          type: string;
          slug: string;
          title: string;
          status?: CmsStatus;
          excerpt?: string | null;
          body?: Json;
          metadata?: Json;
          cover_media_id?: string | null;
          category_id?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          slug?: string;
          title?: string;
          status?: CmsStatus;
          excerpt?: string | null;
          body?: Json;
          metadata?: Json;
          cover_media_id?: string | null;
          category_id?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cms_revisions: {
        Row: {
          id: string;
          entry_id: string;
          revision_number: number;
          snapshot: Json;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          entry_id: string;
          revision_number: number;
          snapshot?: Json;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          entry_id?: string;
          revision_number?: number;
          snapshot?: Json;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      cms_comments: {
        Row: {
          id: string;
          entry_id: string;
          author_name: string;
          author_email: string | null;
          body: string;
          status: CommentStatus;
          ip_hash: string | null;
          created_at: string;
          updated_at: string;
          moderated_by: string | null;
          moderated_at: string | null;
        };
        Insert: {
          id?: string;
          entry_id: string;
          author_name: string;
          author_email?: string | null;
          body: string;
          status?: CommentStatus;
          ip_hash?: string | null;
          created_at?: string;
          updated_at?: string;
          moderated_by?: string | null;
          moderated_at?: string | null;
        };
        Update: {
          id?: string;
          entry_id?: string;
          author_name?: string;
          author_email?: string | null;
          body?: string;
          status?: CommentStatus;
          ip_hash?: string | null;
          created_at?: string;
          updated_at?: string;
          moderated_by?: string | null;
          moderated_at?: string | null;
        };
        Relationships: [];
      };
      site_content: {
        Row: {
          key: string;
          value: Json;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          key: string;
          value?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: number;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          meta: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Update: {
          id?: number;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      authorize: {
        Args: { requested: AppPermission };
        Returns: boolean;
      };
      has_role: {
        Args: { check_role: AppRole };
        Returns: boolean;
      };
      is_superadmin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_developer: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      has_any_staff_role: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      current_user_roles: {
        Args: Record<string, never>;
        Returns: AppRole[];
      };
    };
    Enums: {
      app_role: AppRole;
      app_permission: AppPermission;
      cms_status: CmsStatus;
      comment_status: CommentStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type UserRole = Database["public"]["Tables"]["user_roles"]["Row"];
export type MediaAsset = Database["public"]["Tables"]["media_assets"]["Row"];
export type CmsEntry = Database["public"]["Tables"]["cms_entries"]["Row"];
export type CmsCategory = Database["public"]["Tables"]["cms_categories"]["Row"];
export type CmsComment = Database["public"]["Tables"]["cms_comments"]["Row"];
export type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];
