import { serve } from "https://deno.land/std@0.140.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  try {
    // Load environment variables
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = Deno.env.toObject();
    const COVER_BUCKET_NAME = "covers";

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing required environment variables");
    }

    // Create a Supabase client with admin privileges
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Parse request body (contains new row data)
    const { record } = await req.json();

    if (!record?.cover_url || !record?.cover_bucket_filepath) {
      return new Response(JSON.stringify({ error: "Invalid record format" }), { status: 400 });
    }

    console.log(`Fetching image from: ${record.cover_url}`);

    // Fetch the book cover image
    const response = await fetch(record.cover_url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    const imageData = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "image/jpeg";

    console.log(`Uploading image to: ${record.cover_bucket_filepath}`);

    const fileName = record.cover_bucket_filepath.split("/").pop();
    
    if (!fileName) {
      throw new Error("Invalid file path");
    }

    // Upload the image to Supabase Storage
    const { error } = await supabase.storage
      .from(COVER_BUCKET_NAME)
      .upload(fileName, imageData, {
        contentType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }

    console.log("Upload successful!");

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    if (err instanceof Error) {
      console.error("Error:", err.message);
      return new Response(JSON.stringify({ error: err.message }), { status: 500 });
    } else {
      console.error("Unknown error:", err);
      return new Response(JSON.stringify({ error: "Unknown error occurred" }), { status: 500 });
    }
  }
});
