// supabase/functions/impute-genres/index.ts
import { serve } from "https://deno.land/std@0.140.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { GoogleGenerativeAI } from "https://esm.sh/@google/generative-ai@latest";


const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = Deno.env.toObject();
const { GOOGLE_API_KEY } = Deno.env.toObject();

// Create a Supabase client using the Service Role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Create our Gemini 2.0 client
const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);

// Initialize the model with your system instructions
const model = genAI.getGenerativeModel(
  {
    model: "models/gemini-2.0-flash",
    systemInstruction: `
      You can only respond with up to 4 comma-separated genres for the provided Book Title, ISBN (if available), and Author(s).
      You cannot respond with any other text besides these potential comma-separated strings of text.
      If you cannot find any valid genres or are unsure, respond with: No Genres Found!
    `.trim(),
  },
  { apiVersion: "v1beta" },
);

// The main handler, which Supabase calls when this Edge Function is invoked.
serve(async (_req) => {
  try {
    // 1) Fetch up to 10 books where genres = ["N/A"]
    const { data: books, error: fetchError } = await supabase
      .from("books")
      .select("*")
      .eq("genres", '{"N/A"}')
      .limit(10);

    if (fetchError) {
      console.error("Error fetching books:", fetchError);
      return new Response(JSON.stringify({ error: fetchError.message }), { status: 500 });
    }

    if (!books || books.length === 0) {
      return new Response("No books found with ['N/A'] genres.", { status: 200 });
    }

    // 2) For each book, call Gemini to impute genres
    for (const book of books) {
      const title = book.title || "";
      // if the first character of the isbn is negative, set it to empty string
      const isbn = book.isbn?.charAt(0) === "-" ? "" : book.isbn || "";
      const author = book.author || "";

      // Build the user message to the model
      const userPrompt = `Book Title: ${title}\nISBN: ${isbn}\nAuthor(s): ${author}`;

      try {
        const result = await model.generateContent({
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            maxOutputTokens: 500,
            temperature: 0.0,
          },
        });

        const rawResponse =
          result?.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

        // 3) If Gemini responds "No Genres Found!" or length > 100 chars, skip updating
        if (rawResponse === "No Genres Found!" || rawResponse.length > 100) {
          console.log(`Skipping book ID ${book.id}; rawResponse was invalid or too long.`);
          continue;
        }

        // 4) Parse comma-separated genres
        const newGenres = rawResponse
          .split(",")
          .map((g) => g.trim())
          .filter((g) => g.length > 0);

        // Finally, update the book’s row
        const { error: updateError } = await supabase
          .from("books")
          .update({ genres: newGenres })
          .eq("isbn", book.isbn);

        if (updateError) {
          console.error(`Error updating book ID ${book.id} genres:`, updateError);
        } else {
          console.log(`Successfully updated book ID ${book.id} with genres: ${newGenres}`);
        }
      } catch (genError) {
        console.error(`Error generating genres for book ID ${book.id}:`, genError);
      }
    }

    // Return success response
    return new Response("Genres imputation completed successfully.", { status: 200 });
  } catch (error) {
    console.error("Unhandled error in Edge Function:", error);
    return new Response(JSON.stringify({ error: String(error) }), { status: 500 });
  }
});
