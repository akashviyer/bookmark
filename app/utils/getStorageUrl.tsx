import { supabase } from "../../supabase";

/**
 * Get a public CDN URL for a file in Supabase Storage.
 * @param bucket - The name of the storage bucket (e.g. "avatars")
 * @param path - The file path inside the bucket (e.g. "user123.jpg")
 * @returns The public URL or null
 */
export const getStorageUrl = (bucket: string, path: string | null): string | null => {
  if (!path) return null;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || null;
};
