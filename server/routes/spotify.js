import { Router } from 'express';
import { SpotifyClient } from '../services/spotify.js';

const router = Router();

// Generate Spotify auth URL
router.get('/auth-url', (req, res) => {
  const scopes = [
    'playlist-read-private',
    'playlist-read-collaborative',
    'playlist-modify-public',
    'playlist-modify-private'
  ];

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.SPOTIFY_CLIENT_ID,
    scope: scopes.join(' '),
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
    show_dialog: 'true'
  });

  res.json({ url: `https://accounts.spotify.com/authorize?${params}` });
});

// Handle Spotify OAuth callback
router.get('/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    return res.redirect(`${process.env.CLIENT_URL}?error=${error}`);
  }

  try {
    const tokenData = await SpotifyClient.exchangeCode(code);
    const params = new URLSearchParams({
      spotify_token: tokenData.access_token,
      spotify_refresh: tokenData.refresh_token
    });
    res.redirect(`${process.env.CLIENT_URL}?${params}`);
  } catch (err) {
    console.error('Spotify callback error:', err);
    res.redirect(`${process.env.CLIENT_URL}?error=auth_failed`);
  }
});

// Get user's playlists
router.get('/playlists', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const client = new SpotifyClient(token);
    const playlists = await client.getPlaylists();
    res.json(playlists);
  } catch (err) {
    console.error('Get playlists error:', err);
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

// Get playlist tracks
router.get('/playlists/:id/tracks', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const client = new SpotifyClient(token);
    const tracks = await client.getPlaylistTracks(req.params.id);
    res.json(tracks);
  } catch (err) {
    console.error('Get tracks error:', err);
    res.status(500).json({ error: 'Failed to fetch tracks' });
  }
});

export default router;
