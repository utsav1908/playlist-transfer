import { Router } from 'express';
import { AppleMusicClient } from '../services/apple.js';

const router = Router();

// Get Apple Music developer token (for MusicKit JS initialization)
router.get('/token', (req, res) => {
  try {
    const token = AppleMusicClient.generateDeveloperToken();
    res.json({ token });
  } catch (err) {
    console.error('Apple token generation error:', err);
    res.status(500).json({ error: 'Failed to generate Apple Music token' });
  }
});

// Get user's playlists (requires user music token from MusicKit JS)
router.get('/playlists', async (req, res) => {
  const musicUserToken = req.headers['music-user-token'];
  if (!musicUserToken) return res.status(401).json({ error: 'No music user token' });

  try {
    const client = new AppleMusicClient(musicUserToken);
    const playlists = await client.getPlaylists();
    res.json(playlists);
  } catch (err) {
    console.error('Apple playlists error:', err);
    res.status(500).json({ error: 'Failed to fetch Apple Music playlists' });
  }
});

// Get playlist tracks
router.get('/playlists/:id/tracks', async (req, res) => {
  const musicUserToken = req.headers['music-user-token'];
  if (!musicUserToken) return res.status(401).json({ error: 'No music user token' });

  try {
    const client = new AppleMusicClient(musicUserToken);
    const tracks = await client.getPlaylistTracks(req.params.id);
    res.json(tracks);
  } catch (err) {
    console.error('Apple tracks error:', err);
    res.status(500).json({ error: 'Failed to fetch tracks' });
  }
});

export default router;
