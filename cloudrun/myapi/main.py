import os
import jwt
import asyncpg
import redis.asyncio as aioredis
from jwt.exceptions import InvalidTokenError
from typing import Optional, Dict, Any
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware

# Environment variables
SUPABASE_URL = os.getenv("SUPABASE_URL", "your-supabase-url")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "your-jwt-secret")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://...")
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

# Globals for pools
db_pool: Optional[asyncpg.Pool] = None
redis_client: Optional[aioredis.Redis] = None

# ---------- Lifespan (startup/shutdown) ----------
@asynccontextmanager
async def lifespan(app: FastAPI):
    global db_pool, redis_client
    # Startup
    db_pool = await asyncpg.create_pool(DATABASE_URL)
    redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)
    yield
    # Shutdown
    await db_pool.close()
    await redis_client.close()

app = FastAPI(lifespan=lifespan)

# ---------- Middleware ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Auth ----------
async def verify_supabase_token(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """Verify Supabase JWT token"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header missing")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = jwt.decode(
            token,
            SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated"
        )
        return payload  # user info (sub = user_id)
    except InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ---------- Routes ----------
@app.post("/compare-next")
async def compare_next(
    data: Dict[str, str],
    user=Depends(verify_supabase_token),
):
    """
    Called when the user clicks on one of the two books.
    Body should contain:
    {
      "comparisonId": "...",
      "winnerIsbn": "...",
      "loserIsbn": "..."
    }
    """
    sess_key = data.get("comparisonId")
    winner_isbn = data.get("winnerIsbn")
    loser_isbn = data.get("loserIsbn")

    if not sess_key or not winner_isbn or not loser_isbn:
        raise HTTPException(status_code=400, detail="Missing required fields")

    # Mark winner/loser (store result for analytics)
    await redis_client.hset(f"{sess_key}:results", mapping={
        winner_isbn: "win",
        loser_isbn: "loss"
    })

    # Pick next candidate (for simplicity: nearest score above winner)
    # You can refine this logic as in your Deno function
    next_candidate = await redis_client.zrangebyscore(
        sess_key, min="(", max="+inf", start=0, num=1
    )

    if not next_candidate:
        return {"done": True, "message": "No more candidates"}

    next_isbn = next_candidate[0]

    # Lookup metadata from Postgres
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT b.isbn, b.title, b.cover_url
            FROM books b
            WHERE b.isbn = $1
            """,
            next_isbn
        )
    
    if not row:
        raise HTTPException(status_code=404, detail="Next book not found")

    return {
        "comparisonId": comparison_id,
        "book": {
            "isbn": row["isbn"],
            "title": row["title"],
            "cover_url": row["cover_url"]
        }
    }
