"""GreenEye Music - Backend API"""
import os
import uuid
import base64
import logging
import random
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import httpx
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Cookie, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# Mongo
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

app = FastAPI(title="GreenEye Music API")
api_router = APIRouter(prefix="/api")

logger = logging.getLogger("greeneye")
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")


# ----------------- Models -----------------
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime


class SessionRequest(BaseModel):
    session_id: str


class PostGenerateRequest(BaseModel):
    artist_name: str
    song_title: str
    genre: str
    mood: str
    description: Optional[str] = ""
    platforms: List[str] = ["instagram", "tiktok"]
    include_image: bool = True


class CaptionVariant(BaseModel):
    platform: str
    style: str
    caption: str
    hashtags: List[str]


class ImageVariant(BaseModel):
    platform: str
    aspect_ratio: str
    mime_type: str
    data: str  # base64


class Post(BaseModel):
    post_id: str
    user_id: str
    artist_name: str
    song_title: str
    genre: str
    mood: str
    description: str
    platforms: List[str]
    captions: List[CaptionVariant]
    images: List[ImageVariant] = []
    created_at: datetime


class PostSummary(BaseModel):
    post_id: str
    artist_name: str
    song_title: str
    genre: str
    mood: str
    platforms: List[str]
    caption_count: int
    image_count: int
    scheduled_at: Optional[str] = None
    status: Optional[str] = None
    created_at: datetime


# ----------------- Auth Helpers -----------------
async def get_current_user(request: Request) -> User:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("authorization") or request.headers.get("Authorization")
        if auth and auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")

    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")

    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")

    if isinstance(user_doc.get("created_at"), str):
        user_doc["created_at"] = datetime.fromisoformat(user_doc["created_at"])
    return User(**user_doc)


# ----------------- Basic -----------------
@api_router.get("/")
async def root():
    return {"service": "GreenEye Music API", "status": "ok"}


# ----------------- Auth Endpoints -----------------
@api_router.post("/auth/session")
async def create_session(payload: SessionRequest, response: Response):
    """Exchange Emergent session_id for our session_token cookie."""
    async with httpx.AsyncClient(timeout=15.0) as http:
        r = await http.get(EMERGENT_AUTH_URL, headers={"X-Session-ID": payload.session_id})
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session_id")
    data = r.json()
    email = data.get("email")
    name = data.get("name", email)
    picture = data.get("picture")
    session_token = data.get("session_token")
    if not (email and session_token):
        raise HTTPException(status_code=500, detail="Incomplete auth response")

    # Upsert user
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one(
            {
                "user_id": user_id,
                "email": email,
                "name": name,
                "picture": picture,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one(
        {
            "session_token": session_token,
            "user_id": user_id,
            "expires_at": expires_at.isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )
    return {
        "user": {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
        }
    }


@api_router.get("/auth/me")
async def auth_me(request: Request):
    user = await get_current_user(request)
    return user.model_dump()


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"ok": True}


# ----------------- Post Generation -----------------
CAPTION_STYLES = [
    ("instagram", "Hype Drop", "Create an exciting, hype-driven Instagram caption that announces the release. 2-3 short lines, emojis sparingly."),
    ("instagram", "Storyteller", "Write a thoughtful, storytelling Instagram caption (3-4 lines) that shares the emotion behind the song."),
    ("tiktok", "Viral Hook", "Create a punchy, fast TikTok caption (1-2 short lines) built around a hook that invites engagement."),
    ("tiktok", "Question Trend", "Write a TikTok caption that asks a question to spark comments. 1-2 lines."),
]


async def generate_captions(req: PostGenerateRequest) -> List[CaptionVariant]:
    variants: List[CaptionVariant] = []
    targets = [s for s in CAPTION_STYLES if s[0] in req.platforms]
    if not targets:
        targets = CAPTION_STYLES

    for platform, style, instruction in targets:
        session_id = f"caption_{uuid.uuid4().hex[:8]}"
        system_msg = (
            "You are an expert music social-media copywriter for independent artists. "
            "Return ONLY the caption text (no explanation, no quotes). Keep captions authentic, bold, "
            "and tailored to the platform. Include 4-6 relevant hashtags on the last line prefixed with #."
        )
        prompt = (
            f"Artist: {req.artist_name}\n"
            f"Song: {req.song_title}\n"
            f"Genre: {req.genre}\n"
            f"Mood: {req.mood}\n"
            f"Extra context: {req.description or 'n/a'}\n\n"
            f"Target: {platform.upper()} — style: {style}\n"
            f"Instruction: {instruction}\n"
            "Output format: caption text on first lines, then a final line with hashtags only."
        )
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=session_id,
                system_message=system_msg,
            ).with_model("openai", "gpt-4o-mini")
            text = await chat.send_message(UserMessage(text=prompt))
            text = (text or "").strip()
            # Split caption vs hashtags (last line starting with #)
            lines = [ln for ln in text.split("\n") if ln.strip()]
            hashtags: List[str] = []
            caption_lines = lines
            if lines and lines[-1].strip().startswith("#"):
                hashtags = [h for h in lines[-1].split() if h.startswith("#")]
                caption_lines = lines[:-1]
            caption_text = "\n".join(caption_lines).strip()
        except Exception as e:
            logger.warning(f"caption gen failed: {e}")
            caption_text = f"{req.song_title} — out now. {req.mood} {req.genre} energy from {req.artist_name}."
            hashtags = [f"#{req.genre.replace(' ', '').lower()}", "#newmusic", "#indieartist", "#nowplaying"]
        variants.append(
            CaptionVariant(
                platform=platform,
                style=style,
                caption=caption_text,
                hashtags=hashtags,
            )
        )
    return variants


async def generate_images(req: PostGenerateRequest) -> List[ImageVariant]:
    if not req.include_image:
        return []
    targets = []
    if "instagram" in req.platforms:
        targets.append(("instagram", "1:1"))
    if "tiktok" in req.platforms:
        targets.append(("tiktok", "9:16"))
    if not targets:
        targets = [("instagram", "1:1")]

    results: List[ImageVariant] = []
    for platform, ratio in targets:
        prompt = (
            f"High-end social media cover artwork for a {req.genre} song titled '{req.song_title}' "
            f"by artist '{req.artist_name}'. Mood: {req.mood}. {req.description}. "
            f"Design for {platform.upper()} in {ratio} aspect ratio. "
            f"Bold typography optional, cinematic lighting, premium finish, modern music poster aesthetic. "
            f"No watermarks, no low-quality elements."
        )
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"img_{uuid.uuid4().hex[:8]}",
                system_message="You are a creative AI image generator.",
            ).with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])
            _text, images = await chat.send_message_multimodal_response(UserMessage(text=prompt))
            if images:
                img = images[0]
                results.append(
                    ImageVariant(
                        platform=platform,
                        aspect_ratio=ratio,
                        mime_type=img.get("mime_type", "image/png"),
                        data=img["data"],
                    )
                )
        except Exception as e:
            logger.warning(f"image gen failed for {platform}: {e}")
    return results


@api_router.post("/posts/generate")
async def generate_post(req: PostGenerateRequest, request: Request):
    user = await get_current_user(request)
    captions = await generate_captions(req)
    images = await generate_images(req)

    post_id = f"post_{uuid.uuid4().hex[:12]}"
    created_at = datetime.now(timezone.utc)
    post_doc = {
        "post_id": post_id,
        "user_id": user.user_id,
        "artist_name": req.artist_name,
        "song_title": req.song_title,
        "genre": req.genre,
        "mood": req.mood,
        "description": req.description or "",
        "platforms": req.platforms,
        "captions": [c.model_dump() for c in captions],
        "images": [i.model_dump() for i in images],
        "created_at": created_at.isoformat(),
    }
    await db.posts.insert_one(post_doc)
    post_doc.pop("_id", None)
    post_doc["created_at"] = created_at
    return Post(**post_doc).model_dump()


@api_router.get("/posts")
async def list_posts(request: Request):
    user = await get_current_user(request)
    cursor = db.posts.find({"user_id": user.user_id}, {"_id": 0, "images": 0}).sort("created_at", -1)
    posts = await cursor.to_list(200)
    result = []
    for p in posts:
        created_at = p.get("created_at")
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        result.append(
            PostSummary(
                post_id=p["post_id"],
                artist_name=p["artist_name"],
                song_title=p["song_title"],
                genre=p["genre"],
                mood=p["mood"],
                platforms=p.get("platforms", []),
                caption_count=len(p.get("captions", [])),
                image_count=len(p.get("images_meta", p.get("platforms", []))),
                scheduled_at=p.get("scheduled_at"),
                status=p.get("status"),
                created_at=created_at,
            ).model_dump()
        )
    return result


@api_router.get("/posts/{post_id}")
async def get_post(post_id: str, request: Request):
    user = await get_current_user(request)
    p = await db.posts.find_one({"post_id": post_id, "user_id": user.user_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Post not found")
    if isinstance(p.get("created_at"), str):
        p["created_at"] = datetime.fromisoformat(p["created_at"])
    return p


@api_router.delete("/posts/{post_id}")
async def delete_post(post_id: str, request: Request):
    user = await get_current_user(request)
    res = await db.posts.delete_one({"post_id": post_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")
    return {"ok": True}


# ----------------- Scheduling / Calendar -----------------
VALID_STATUSES = {"draft", "scheduled", "ready", "published"}


class PostUpdateRequest(BaseModel):
    scheduled_at: Optional[str] = None  # ISO8601 string or empty to clear
    status: Optional[str] = None


@api_router.patch("/posts/{post_id}")
async def update_post(post_id: str, req: PostUpdateRequest, request: Request):
    user = await get_current_user(request)
    update = {}
    unset = {}
    if req.scheduled_at is not None:
        if req.scheduled_at == "":
            unset["scheduled_at"] = ""
        else:
            try:
                # validate
                datetime.fromisoformat(req.scheduled_at.replace("Z", "+00:00"))
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid scheduled_at")
            update["scheduled_at"] = req.scheduled_at
    if req.status is not None:
        if req.status not in VALID_STATUSES:
            raise HTTPException(status_code=400, detail="Invalid status")
        update["status"] = req.status
    if not update and not unset:
        raise HTTPException(status_code=400, detail="Nothing to update")
    ops = {}
    if update:
        ops["$set"] = update
    if unset:
        ops["$unset"] = unset
    res = await db.posts.update_one({"post_id": post_id, "user_id": user.user_id}, ops)
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")
    p = await db.posts.find_one({"post_id": post_id, "user_id": user.user_id}, {"_id": 0})
    return p


@api_router.get("/calendar")
async def calendar(request: Request):
    user = await get_current_user(request)
    cursor = db.posts.find(
        {"user_id": user.user_id, "scheduled_at": {"$nin": [None, ""], "$exists": True}},
        {"_id": 0, "images": 0},
    )
    posts = await cursor.to_list(500)
    out = []
    for p in posts:
        out.append({
            "post_id": p["post_id"],
            "song_title": p["song_title"],
            "artist_name": p["artist_name"],
            "platforms": p.get("platforms", []),
            "scheduled_at": p["scheduled_at"],
            "status": p.get("status", "scheduled"),
        })
    out.sort(key=lambda x: x["scheduled_at"])
    return out


# ----------------- Integrations (Meta / YouTube / Spotify) -----------------
PROVIDER_ENV = {
    "meta": ("META_APP_ID", "META_APP_SECRET"),
    "youtube": ("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"),
    "spotify": ("SPOTIFY_CLIENT_ID", "SPOTIFY_CLIENT_SECRET"),
}

PROVIDER_OAUTH = {
    "meta": {
        "auth_url": "https://www.facebook.com/v19.0/dialog/oauth",
        "scope": "public_profile,email,pages_show_list,instagram_basic,instagram_content_publish",
    },
    "youtube": {
        "auth_url": "https://accounts.google.com/o/oauth2/v2/auth",
        "scope": "https://www.googleapis.com/auth/youtube.readonly",
    },
    "spotify": {
        "auth_url": "https://accounts.spotify.com/authorize",
        "scope": "user-read-private user-read-email user-top-read user-follow-read",
    },
}


def _provider_configured(provider: str) -> bool:
    envs = PROVIDER_ENV.get(provider)
    if not envs:
        return False
    return all(bool(os.environ.get(k)) for k in envs)


@api_router.get("/integrations/status")
async def integrations_status(request: Request):
    user = await get_current_user(request)
    conns = await db.user_connections.find({"user_id": user.user_id}, {"_id": 0}).to_list(10)
    by_provider = {c["provider"]: c for c in conns}
    out = {}
    for provider in PROVIDER_ENV.keys():
        c = by_provider.get(provider)
        out[provider] = {
            "configured": _provider_configured(provider),
            "connected": bool(c),
            "profile": (c or {}).get("profile"),
            "connected_at": (c or {}).get("connected_at"),
        }
    return out


@api_router.post("/integrations/{provider}/connect")
async def connect_start(provider: str, request: Request):
    user = await get_current_user(request)
    if provider not in PROVIDER_ENV:
        raise HTTPException(status_code=404, detail="Unknown provider")
    if not _provider_configured(provider):
        missing = ", ".join(PROVIDER_ENV[provider])
        raise HTTPException(
            status_code=503,
            detail=f"{provider.capitalize()} OAuth is not configured yet. Set {missing} in backend .env to enable.",
        )
    client_id_env, _ = PROVIDER_ENV[provider]
    client_id = os.environ[client_id_env]
    redirect_env = f"{provider.upper()}_REDIRECT_URI"
    redirect_uri = os.environ.get(redirect_env, "")
    oauth = PROVIDER_OAUTH[provider]
    state = f"{user.user_id}:{uuid.uuid4().hex[:8]}"
    await db.oauth_states.insert_one(
        {"state": state, "user_id": user.user_id, "provider": provider, "created_at": datetime.now(timezone.utc).isoformat()}
    )
    # Build OAuth URL (scaffold; real callback exchange happens in /integrations/{provider}/callback)
    from urllib.parse import urlencode

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": oauth["scope"],
        "state": state,
    }
    return {"authorize_url": f"{oauth['auth_url']}?{urlencode(params)}"}


@api_router.get("/integrations/{provider}/callback")
async def connect_callback(provider: str, request: Request, code: Optional[str] = None, state: Optional[str] = None):
    """Scaffold callback. When provider keys are configured, this exchanges code->token and stores the connection.
    Until the provider-specific token-exchange block is implemented, this marks the connection as pending."""
    if provider not in PROVIDER_ENV:
        raise HTTPException(status_code=404, detail="Unknown provider")
    if not (code and state):
        raise HTTPException(status_code=400, detail="Missing code or state")
    state_doc = await db.oauth_states.find_one({"state": state, "provider": provider}, {"_id": 0})
    if not state_doc:
        raise HTTPException(status_code=400, detail="Invalid state")
    await db.oauth_states.delete_one({"state": state})

    # TODO: Real token exchange per provider. Scaffold stores the raw code so you can wire it up when keys are set.
    await db.user_connections.update_one(
        {"user_id": state_doc["user_id"], "provider": provider},
        {
            "$set": {
                "user_id": state_doc["user_id"],
                "provider": provider,
                "raw_code": code,
                "profile": {"display_name": f"{provider.capitalize()} Account"},
                "connected_at": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )
    return {"ok": True, "provider": provider}


@api_router.delete("/integrations/{provider}")
async def disconnect_provider(provider: str, request: Request):
    user = await get_current_user(request)
    if provider not in PROVIDER_ENV:
        raise HTTPException(status_code=404, detail="Unknown provider")
    await db.user_connections.delete_one({"user_id": user.user_id, "provider": provider})
    return {"ok": True}


# ----------------- Dashboard Stats -----------------
@api_router.get("/dashboard/stats")
async def dashboard_stats(request: Request):
    user = await get_current_user(request)
    total_posts = await db.posts.count_documents({"user_id": user.user_id})
    cursor = db.posts.find({"user_id": user.user_id}, {"_id": 0, "images": 0}).sort("created_at", -1).limit(5)
    recent = await cursor.to_list(5)
    recent_items = []
    for p in recent:
        ca = p.get("created_at")
        if isinstance(ca, str):
            ca = datetime.fromisoformat(ca)
        recent_items.append(
            {
                "post_id": p["post_id"],
                "song_title": p["song_title"],
                "genre": p["genre"],
                "platforms": p.get("platforms", []),
                "created_at": ca.isoformat() if ca else None,
            }
        )
    return {
        "total_posts": total_posts,
        "mock_monthly_streams": 48213 + total_posts * 124,
        "mock_youtube_views": 102400 + total_posts * 340,
        "mock_followers_growth": 3.6,
        "recent_posts": recent_items,
    }


# ----------------- Mocked Insights -----------------
def _mock_timeseries(days: int, base: int, variance: float):
    rng = random.Random(days * base)
    today = datetime.now(timezone.utc).date()
    data = []
    value = base
    for i in range(days, 0, -1):
        d = today - timedelta(days=i)
        value = max(10, int(value + rng.uniform(-variance, variance * 1.1)))
        data.append({"date": d.isoformat(), "value": value})
    return data


@api_router.get("/insights/youtube")
async def youtube_insights(request: Request):
    await get_current_user(request)
    return {
        "channel": {
            "name": "GreenEye Artist Channel",
            "subscribers": 48230,
            "total_views": 2140090,
            "watch_time_hours": 184023,
            "subscriber_growth_pct": 4.8,
        },
        "views_over_time": _mock_timeseries(30, 6400, 800),
        "watch_time_over_time": _mock_timeseries(30, 420, 60),
        "top_videos": [
            {"title": "Midnight Drive (Official Music Video)", "views": 312400, "likes": 18430, "published": "2025-11-12"},
            {"title": "Acoustic Session — 'Paper Skies'", "views": 204210, "likes": 12120, "published": "2025-10-02"},
            {"title": "Studio Vlog #07 — Mixing the new EP", "views": 121080, "likes": 7090, "published": "2025-09-18"},
            {"title": "Live at Greenhouse Sessions", "views": 98240, "likes": 5420, "published": "2025-08-24"},
            {"title": "Behind the Scenes: 'Silver Cascade'", "views": 73810, "likes": 4110, "published": "2025-08-05"},
        ],
        "traffic_sources": [
            {"source": "YouTube Search", "pct": 34},
            {"source": "Suggested Videos", "pct": 28},
            {"source": "External", "pct": 17},
            {"source": "Browse Features", "pct": 12},
            {"source": "Other", "pct": 9},
        ],
    }


@api_router.get("/insights/spotify")
async def spotify_insights(request: Request):
    await get_current_user(request)
    return {
        "artist": {
            "name": "GreenEye Artist",
            "monthly_listeners": 214820,
            "followers": 62480,
            "total_streams": 5421030,
            "listener_growth_pct": 6.2,
        },
        "streams_over_time": _mock_timeseries(30, 18400, 2100),
        "listeners_over_time": _mock_timeseries(30, 7200, 900),
        "top_tracks": [
            {"title": "Midnight Drive", "streams": 1024310, "saves": 84120},
            {"title": "Paper Skies", "streams": 812430, "saves": 62140},
            {"title": "Silver Cascade", "streams": 612920, "saves": 48210},
            {"title": "Green Room", "streams": 412470, "saves": 31020},
            {"title": "Atlas Fade", "streams": 314840, "saves": 23210},
        ],
        "top_countries": [
            {"country": "United States", "listeners": 68420},
            {"country": "United Kingdom", "listeners": 42310},
            {"country": "Germany", "listeners": 31240},
            {"country": "Brazil", "listeners": 24120},
            {"country": "Canada", "listeners": 19810},
            {"country": "Australia", "listeners": 14920},
        ],
        "playlists_features": [
            {"name": "Indie Gold", "adds": 124, "followers": 842100},
            {"name": "Chill Forest", "adds": 98, "followers": 412300},
            {"name": "New Music Friday", "adds": 52, "followers": 4120000},
        ],
    }


# Register router + CORS
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
