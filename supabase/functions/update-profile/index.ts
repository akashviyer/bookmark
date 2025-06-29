import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req: Request) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const token = req.headers.get("Authorization")?.replace("Bearer ", "");
  const userRes = await supabase.auth.getUser(token);
  const user = userRes.data.user;

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { bio, profile_pic } = await req.json();

  const { error } = await supabase
    .from("users")
    .update({ bio, profile_pic })
    .eq("id", user.id);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true }), { status: 200 });
});
