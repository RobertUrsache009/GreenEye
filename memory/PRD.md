# GreenEye Music — PRD

## Original problem statement
> I want to build a SaaS, first local and than go live. The platform should have Google and meta OAuth. The name of the project is GreenEye Music and wants to provide the artists the possibility to promote their music. In the app they can make posts with variations for instagram and tiktok, view youtube and spotify insights.

## User persona
Independent music artists who self-release and need a light command center to promote each song across Instagram / TikTok and to watch YouTube + Spotify momentum.

## Core requirements (static)
- Auth: Google OAuth (Emergent-managed for MVP; Meta OAuth deferred)
- Post studio: generate caption variations (Instagram + TikTok) and matching cover images per platform
- Insights: YouTube + Spotify dashboards
- No auto-publish — artist copies captions and downloads images for manual posting
- Visual system: white background, #092C20 for buttons/sidebar/menus with white text

## Architecture
- **Backend**: FastAPI (`/app/backend/server.py`), Motor (MongoDB), emergentintegrations (GPT-4o-mini for captions, Gemini 3.1 Flash Image Preview for images), Emergent Google OAuth for auth
- **Frontend**: React 19 + react-router v7, Tailwind, shadcn/ui, Recharts for analytics, axios with credentials, Outfit + Manrope fonts
- **DB collections**: `users`, `user_sessions`, `posts`

## What's been implemented (2026-02-17)
- Landing page with hero, features, insights block, how-it-works, final CTA
- Emergent Google OAuth flow: `/api/auth/session`, `/api/auth/me`, `/api/auth/logout`; cookie-first with Bearer header fallback
- Dashboard with stats cards + recent posts + "Today's idea" CTA
- Create Post studio: form (artist, song, genre, mood, description, platform chips, image toggle), generates caption variants + cover images, per-caption copy, per-image download
- Library page: list + detail view with delete
- YouTube Insights page: area chart for views, pie chart for traffic sources, top videos list (MOCKED)
- Spotify Insights page: streams/listeners line charts, top tracks, top countries bar chart, editorial playlist features (MOCKED)
- Settings / Sign out
- Sidebar navigation with #092C20 background and white text
- Automated backend + frontend tests passing (13/13 backend, all frontend pages render)

## Prioritized backlog
- P1: Meta / Facebook OAuth (deferred in MVP)
- P1: Real YouTube Data API integration for insights
- P1: Real Spotify for Artists / Spotify API integration
- P2: Scheduling + calendar view (draft → schedule → auto-post via Meta Graph API and TikTok API)
- P2: Multi-account workspaces / collaboration (manager + artist roles)
- P2: A/B test captions, engagement benchmarks, best-time-to-post recommendations
- P3: Billing (Stripe) for Pro tier: higher generation limits + real-time insights

## Next tasks
1. Hook up real YouTube + Spotify APIs behind the existing `/api/insights/*` endpoints
2. Add Meta OAuth when dev accounts approved
3. Add post scheduling + draft workflow
