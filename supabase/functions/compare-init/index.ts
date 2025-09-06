// supabase/functions/compare-init/index.ts
import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import { createClient, User } from "https://esm.sh/@supabase/supabase-js@2";
import { redis } from "../_shared/redis.ts";
import {
  SESSION_TTL_SECONDS,
  MIN_SCORE,
  MAX_SCORE,
  keys,
  chooseTarget,
} from "../_shared/compare-logic.ts";

// Define interfaces for type safety
interface RequestBody {
  isbn?: string;
  title?: string;
  text: string;
}

interface UserBookRow {
    isbn: string;
    enjoyment_score: number;
    books: {
        title: string | null;
        cover_url: string | null;
    }[];
}

interface RedisZaddMember {
    score: number;
    member: string;
}

interface RedisZrangeResult {
    member: string;
    score: number;
}

// Initialize Supabase client outside the handler
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") as string;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

serve(async (req: Request) => {
  console.log("⚡ compare-init invoked");
  try {
    const { isbn, title, text }: RequestBody = await req.json();

    const identifier: string | undefined = isbn || title;
    if (!identifier || typeof text !== "string") {
      return json({ error: "Missing 'isbn' or 'title', or invalid 'text'." }, 400);
    }
    const token = req.headers.get("Authorization")?.split("Bearer ")[1]?.trim();
    if (!token) return new Response("Unauthorized", { status: 401 });

    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData?.user) return new Response("Unauthorized", { status: 401 });
    const user: User = userData.user;

    const sessKey = keys.sess(user.id, identifier);
    const zkey = keys.zset(user.id, identifier);
    const thoughtsKey = keys.thoughts(user.id, identifier);

    const enjoymentScore: number = Math.max(
      MIN_SCORE,
      Math.min(text.length % MAX_SCORE, MAX_SCORE)
    );

    await redis.pipeline()
        .set(thoughtsKey, text)
        .hset(sessKey, {
            enjoymentScore: String(enjoymentScore),
            lowestScore: "null",
            highestScore: "null",
        })
        .expire(sessKey, SESSION_TTL_SECONDS)
        .exec();

    const { data: rows, error } = await supabase
      .from("user_books")
      .select(
        `
          isbn,
          enjoyment_score,
          books (
            title,
            cover_url
          )
        `
      )
      .eq("user_id", user.id)
      .not("isbn", "eq", identifier);

    if (error) {
      console.error("❌ Supabase error:", error);
      return json({ error: "Failed to fetch user books." }, 500);
    }
    
    if (!rows || rows.length === 0) {
        return json({ comparisonId: sessKey, book: {} });
    }

    const zaddArgs: RedisZaddMember[] = [];
    const metaByIsbn: Map<string, { title: string | null; cover_url: string | null; }> = new Map();
    for (const r of rows as UserBookRow[]) {
      if (typeof r.enjoyment_score === "number" && r.isbn) {
        zaddArgs.push({ score: r.enjoyment_score, member: r.isbn });
        const book = r.books?.[0];
        metaByIsbn.set(r.isbn, {
          title: book?.title ?? null,
          cover_url: book?.cover_url ?? null,
        });
      }
    }

    await redis.del(zkey);
    await redis.zadd(zkey, ...zaddArgs);
    await redis.expire(zkey, SESSION_TTL_SECONDS);

    const next = await pickNextCandidate({ zkey, initScore: enjoymentScore });
    
    if (!next) {
      return json({ comparisonId: sessKey, book: {} });
    }

    const meta = metaByIsbn.get(next.member);

    return json({
      comparisonId: sessKey,
      book: {
        title: meta?.title ?? null,
        cover_url: meta?.cover_url ?? null,
        isbn: next.member,
      },
    });
  } catch (err) {
    console.error("🔥 compare-init error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});

function json(body: any, status: number = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// -----------------------------------------------------------------------------
//                               Helper Functions
// -----------------------------------------------------------------------------

interface PickNextCandidateParams {
    zkey: string;
    initScore: number;
}

async function pickNextCandidate({ zkey, initScore }: PickNextCandidateParams): Promise<RedisZrangeResult | null> {
    const target = chooseTarget({ initScore, hiLose: null, loWin: null });
    
    const [below, above]: [RedisZrangeResult[], RedisZrangeResult[]] = await redis.pipeline()
      .zrange(zkey, "-inf", `(${target}`, {
        by: "score",
        rev: true,
        limit: 1,
        withScores: true,
      })
      .zrange(zkey, `(${target}`, "+inf", {
        by: "score",
        limit: 1,
        withScores: true,
      })
      .exec();

    const bookBelow = below.length > 0 ? below[0] : null;
    const bookAbove = above.length > 0 ? above[0] : null;

    if (!bookBelow && !bookAbove) {
      return null;
    }
    if (!bookBelow) {
      return bookAbove;
    }
    if (!bookAbove) {
      return bookBelow;
    }

    const scoreBelow: number = Number(bookBelow.score);
    const scoreAbove: number = Number(bookAbove.score);
    const distBelow: number = Math.abs(initScore - scoreBelow);
    const distAbove: number = Math.abs(initScore - scoreAbove);

    return distBelow <= distAbove ? bookBelow : bookAbove;
}