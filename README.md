# Bookmark

**A social reading app for tracking, ranking, and sharing the books you read.**

Bookmark is a cross-platform mobile app (iOS and Android) built with React Native and Expo. You log the books you've read, write down your thoughts, and rank each new book against ones you've already read through quick head-to-head comparisons. You can also follow friends and see what they're reading in a personal feed.

> 🚧 **Status: in active development.** The core reading, profile, and social features work end to end. The comparison-based ranking system is being built now. See the [roadmap](#roadmap).

<p align="center">
  <img src="docs/screenshots/login.png" alt="Bookmark sign-in screen on iPhone" width="260" />
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/feed.png" alt="Bookmark activity feed showing friends' recent reads" width="260" />
</p>
<p align="center"><em>Sign in &nbsp;·&nbsp; Activity feed</em></p>

---

## Features

### Working now
- **Authentication:** email/password sign-up and login with Supabase Auth.
- **Book search:** search millions of titles through the Open Library API. Results are deduplicated and filtered to drop study guides, box sets, and entries without covers.
- **Personal library:** add books to your reading list. Covers are copied into Supabase Storage so they load fast and reliably.
- **AI genre tagging:** when a book has no usable genre data, an Edge Function asks Google Gemini to fill it in, limited to a fixed list of genres.
- **Profiles:** editable profiles with profile pictures and a **Top Genres** breakdown calculated from your library.
- **User search:** search for other readers by name or username, powered by Algolia. An Edge Function keeps the search index in sync with the user table.
- **Follow system:** follow and unfollow other readers.
- **Activity feed:** a feed of recent activity from people you follow. It's built with a Postgres RPC and cached in Redis to keep load times low.

### In progress
- **Comparison-based ranking:** after you finish a book, you write your thoughts and then pick which of two books you liked more. The app narrows down where the new book belongs with a binary-search-style process, so you only make a handful of comparisons instead of rating the book against your whole library. Ranking sessions are stored in Redis.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Mobile client** | React Native, Expo, Expo Router, TypeScript, TanStack Query, React Navigation |
| **Backend** | Supabase (Postgres, Auth, Storage, Edge Functions on Deno) |
| **Services** | Python, FastAPI, Docker, Google Cloud Run |
| **Caching** | Redis (Upstash) |
| **Search** | Algolia (users), Open Library API (books) |
| **AI** | Google Gemini (genre tagging) |

---

## Architecture

```mermaid
flowchart LR
    App["📱 Expo / React Native app"]

    subgraph Supabase
        Auth[Auth]
        DB[(Postgres)]
        Storage[Storage]
        EF["Edge Functions (Deno)"]
    end

    CR["Cloud Run service<br/>(FastAPI)"]
    Redis[(Redis)]
    Algolia[Algolia]
    OL[Open Library API]
    Gemini[Google Gemini]

    App --> Auth
    App --> DB
    App --> EF
    App --> CR
    App --> Algolia
    App --> OL

    EF --> DB
    EF --> Storage
    EF --> Redis
    EF --> Algolia
    EF --> Gemini
    CR --> DB
    CR --> Redis
```

### Supabase Edge Functions

| Function | Purpose |
| --- | --- |
| `compare-init` | Starts a ranking session for a newly read book and picks the first book to compare it against. |
| `retrieve-feed` | Returns the user's activity feed, cached in Redis. |
| `handle-follow-unfollow` | Follows or unfollows another user. |
| `update-profile` | Updates profile details and the profile picture. |
| `save-book-cover` | Copies book covers into Supabase Storage. |
| `imputeGenres` | Uses Gemini to fill in genres for books that don't have any. |
| `algolia-index-users` | Syncs users to the Algolia search index. |

---

## Project Structure

```
app/                 Expo Router screens and client code
  books/             Book detail, thoughts, and comparison screens
  screens/           Main tabs: reading list, add book, profile, feed, auth
  users/             Other users' profiles
  components/        Shared UI components
  utils/             API clients and formatting helpers
supabase/functions/  Edge Functions (Deno / TypeScript)
cloudrun/myapi/      FastAPI service for the ranking flow (Docker / Cloud Run)
```

---

## Getting Started

**Prerequisites:** Node.js, npm, and the [Expo CLI](https://docs.expo.dev/). You'll also need your own Supabase project and Algolia app.

```bash
git clone https://github.com/akashviyer/bookmark.git
cd bookmark
npm install
cp .env.example .env   # then fill in your Supabase and Algolia keys
npx expo start
```

From the Expo dev server, you can open the app in an iOS simulator, an Android emulator, or on a device with Expo Go.

---

## Roadmap

- [x] Authentication and user profiles
- [x] Book search and personal reading list
- [x] AI-assisted genre tagging
- [x] User search, follow system, and activity feed
- [ ] Finish the comparison-based ranking flow
- [ ] Better initial score estimates from written reviews
- [ ] Personalized book recommendations
- [ ] Feed pagination and interactions (likes, comments)
- [ ] App Store / Play Store release
