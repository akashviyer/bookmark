// supabase/functions/_shared/redis.ts
import { Redis } from "@upstash/redis";
const url = Deno.env.get("UPSTASH_REDIS_REST_URL");
const token = Deno.env.get("UPSTASH_REDIS_REST_TOKEN");
export const redis = new Redis({
  url,
  token
});
