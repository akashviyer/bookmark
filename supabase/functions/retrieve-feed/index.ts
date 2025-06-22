import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Redis } from '@upstash/redis';
import { serve } from 'https://deno.land/std@0.170.0/http/server.ts';

// Init Supabase and Redis
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

const redis = new Redis({
  url: Deno.env.get('UPSTASH_REDIS_REST_URL')!,
  token: Deno.env.get('UPSTASH_REDIS_REST_TOKEN')!,
});

serve(async (req) => {
  console.log('⚡ retrieve-feed: function invoked');

  try {
    // Auth
    const authHeader = req.headers.get('Authorization');
    const token = authHeader?.split('Bearer ')[1]?.trim();

    if (!token) {
      console.log('❌ Missing or invalid Authorization header');
      return new Response('Unauthorized', { status: 401 });
    }

    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData?.user) {
      console.log('❌ Auth error:', authError ?? 'No user returned');
      return new Response('Unauthorized', { status: 401 });
    }

    const user = userData.user;
    console.log(`✅ Authenticated user: ${user.id}`);

    const key = `feed:${user.id}:page1`;

    // Try Redis
    console.time('⏱ redis.get');
    const cached = await redis.get(key);

    console.timeEnd('⏱ redis.get');


    if (cached) {
      console.log(`✅ Redis cache HIT for key: ${key}`);
      console.log(`Cache value: ${JSON.stringify(cached)}`);
      return new Response(
        JSON.stringify({ source: 'cache', items: cached }),
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    console.log(`🚨 Redis cache MISS for key: ${key}`);

    // Supabase RPC
    console.time('⏱ supabase.rpc');
    const { data: raw, error } = await supabase.rpc('get_user_feed_json', {
      user_id_input: user.id,
      limit_input: 20,
      offset_input: 0,
    });
    console.timeEnd('⏱ supabase.rpc');

    if (error) {
      console.log('❌ Supabase RPC error:', error);
      return new Response(JSON.stringify({ error }), { status: 500 });
    }

    // RPC returns stringified JSON — parse it
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    console.log('🧠 Parsed RPC data:', JSON.stringify(parsed, null, 2));

    const items = Array.isArray(parsed.items) ? parsed.items : [];
    if (items.length === 0) {
      console.log('📭 No feed items to cache.');
    } else {
      console.log(`✅ Fetched ${items.length} item(s) from DB`);
      console.log('🧾 Sample item:', JSON.stringify(items[0], null, 2));
    }

    // Cache in Redis
    const stringified = JSON.stringify(items);
    console.time('⏱ redis.set');
    await redis.set(key, stringified, { ex: 600 });
    console.timeEnd('⏱ redis.set');

    console.log(`🧠 Cached ${items.length} item(s) under key: ${key}`);

    return new Response(JSON.stringify({ source: 'db', items }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('🔥 Unexpected error in retrieve-feed:', err);
    return new Response('Internal Server Error', { status: 500 });
  }
});
