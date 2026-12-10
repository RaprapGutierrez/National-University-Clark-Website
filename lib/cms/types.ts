import type { CmsEntry, CmsStatus, Json } from "@/lib/supabase/database.types";

export const CMS_TYPES = [
  "page",
  "post",
  "event",
  "news",
  "research",
  "block_page",
] as const;

export type CmsType = (typeof CMS_TYPES)[number];

export type CmsEntryInput = {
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
};

export type CmsListQuery = {
  type?: string;
  status?: CmsStatus | "all";
  q?: string;
  limit?: number;
  offset?: number;
};

export type { CmsEntry, CmsStatus };
