# 🎵 Playlist Transfer

Transfer playlists between **Spotify** and **Apple Music** seamlessly.

## Features

- **Bidirectional transfer** — Spotify → Apple Music and Apple Music → Spotify
- **Smart matching** — Uses ISRC codes for accurate track matching, with fuzzy title/artist fallback
- **Batch processing** — Handles large playlists efficiently
- **Transfer report** — Shows matched tracks, unmatched tracks, and match rate

## How It Works

1. Connect both your Spotify and Apple Music accounts
2. Select a playlist from either platform
3. Click Transfer — the app matches songs using ISRC codes (unique recording identifiers) and creates the playlist on the other platform
4. Review the results to see which tracks transferred successfully

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- A [Spotify Developer](https://developer.spotify.com/dashboard) app
- An [Apple Developer](https://developer.apple.com/) account with a MusicKit key

## Setup

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/playlist-transfer.git
cd playlist-transfer
npm run install:all
```

### 2. Configure Spotify

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Create a new app
3. Set the redirect URI to `http://localhost:3001/api/spotify/callback`
4. Copy the Client ID and Client Secret

### 3. Configure Apple Music

1. Go to [Apple Developer - Keys](https://developer.apple.com/account/resources/authkeys/list)
2. Create a new key with **MusicKit** enabled
3. Download the `.p8` file and place it in the project root as `AuthKey.p8`
4. Note your Team ID (from Membership page) and Key ID

### 4. Environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
SPOTIFY_REDIRECT_URI=http://localhost:3001/api/spotify/callback
APPLE_TEAM_ID=your_team_id
APPLE_KEY_ID=your_key_id
APPLE_PRIVATE_KEY_PATH=./AuthKey.p8
PORT=3001
CLIENT_URL=http://localhost:5173
```

### 5. Run

```bash
npm run dev
```

Open http://localhost:5173

## Deployment

Build the client and run the server:

```bash
npm run build
npm start
```

The server serves the built client from `client/dist/`.

## Tech Stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **APIs:** Spotify Web API, Apple Music API (MusicKit)
- **Matching:** ISRC codes + Levenshtein distance fuzzy matching

## Limitations

- Apple Music requires an active subscription for the user authorization flow
- Some tracks may not match between platforms due to licensing differences
- Rate limits apply on both APIs (the app includes built-in delays)
- Regional catalog differences may affect matching

## License

MIT
