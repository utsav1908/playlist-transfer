import { Router } from 'express';
import { SpotifyClient } from '../services/spotify.js';
import { AppleMusicClient } from '../services/apple.js';
import { matchTracks } from '../services/matcher.js';

const router = Router();

// Transfer from Spotify to Apple Music
router.post('/spotify-to-apple', async (req, res) => {
  const spotifyToken = req.headers.authorization?.replace('Bearer ', '');
  const musicUserToken = req.headers['music-user-token'];
  const { playlistId, playlistName } = req.body;

  if (!spotifyToken || !musicUserToken) {
    return res.status(401).json({ error: 'Both Spotify and Apple Music auth required' });
  }

  try {
    const spotify = new SpotifyClient(spotifyToken);
    const apple = new AppleMusicClient(musicUserToken);

    // Get tracks from Spotify playlist
    const spotifyTracks = await spotify.getPlaylistTracks(playlistId);

    // Match tracks on Apple Music
    const { matched, unmatched } = await matchTracks(spotifyTracks, apple, 'apple');

    // Create playlist on Apple Music
    const applePlaylistId = await apple.createPlaylist(
      playlistName || 'Transferred from Spotify',
      `Transferred from Spotify on ${new Date().toLocaleDateString()}`,
      matched.map(t => t.targetId)
    );

    res.json({
      success: true,
      playlistId: applePlaylistId,
      totalTracks: spotifyTracks.length,
      matched: matched.length,
      unmatched: unmatched.map(t => ({ name: t.name, artist: t.artist }))
    });
  } catch (err) {
    console.error('Transfer Spotify->Apple error:', err);
    res.status(500).json({ error: 'Transfer failed', details: err.message });
  }
});

// Transfer from Apple Music to Spotify
router.post('/apple-to-spotify', async (req, res) => {
  const spotifyToken = req.headers.authorization?.replace('Bearer ', '');
  const musicUserToken = req.headers['music-user-token'];
  const { playlistId, playlistName } = req.body;

  if (!spotifyToken || !musicUserToken) {
    return res.status(401).json({ error: 'Both Spotify and Apple Music auth required' });
  }

  try {
    const spotify = new SpotifyClient(spotifyToken);
    const apple = new AppleMusicClient(musicUserToken);

    // Get tracks from Apple Music playlist
    const appleTracks = await apple.getPlaylistTracks(playlistId);

    // Match tracks on Spotify
    const { matched, unmatched } = await matchTracks(appleTracks, spotify, 'spotify');

    // Get Spotify user ID
    const user = await spotify.getCurrentUser();

    // Create playlist on Spotify
    const spotifyPlaylistId = await spotify.createPlaylist(
      user.id,
      playlistName || 'Transferred from Apple Music',
      `Transferred from Apple Music on ${new Date().toLocaleDateString()}`,
      matched.map(t => t.targetId)
    );

    res.json({
      success: true,
      playlistId: spotifyPlaylistId,
      totalTracks: appleTracks.length,
      matched: matched.length,
      unmatched: unmatched.map(t => ({ name: t.name, artist: t.artist }))
    });
  } catch (err) {
    console.error('Transfer Apple->Spotify error:', err);
    res.status(500).json({ error: 'Transfer failed', details: err.message });
  }
});

export default router;
