import { algoliasearch } from "https://esm.sh/algoliasearch@5?target=deno";
import { createHttpRequester } from "https://esm.sh/@algolia/requester-node-http@5?target=deno";
import { serve } from "https://deno.land/std@0.140.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = Deno.env.toObject();
const { ALGOLIA_APPLICATION_ID, ALGOLIA_WRITE_KEY } = Deno.env.toObject();

// Create a Supabase client using the Service Role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Create an Algolia client
const requester = createHttpRequester();
const algoliaClient = algoliasearch(ALGOLIA_APPLICATION_ID, ALGOLIA_WRITE_KEY, {
  requester,
});

serve(async (_req) => {
  try {
    // Fetch all users with needed fields
    const { data: users, error } = await supabase
      .from("users")
      .select("id, username, is_private, favorite_genres, profile_pic");

    if (error) {
      console.error("Supabase error:", error.message);
      return new Response(`Supabase error: ${error.message}`, { status: 500 });
    }

    const response = await algoliaClient.saveObjects({
        indexName: "users",
        objects: users.map((user) => ({
          objectID: user.id,
          username: user.username,
          is_private: user.is_private,
          favorite_genres: user.favorite_genres || [],
        })),
    })

    return new Response(`Successfully indexed ${response.length} users.`, { status: 200 });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(`Unexpected error: ${err}`, { status: 500 });
  }
});
