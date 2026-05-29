import { useState, useEffect, useCallback } from 'react';
import AuthSection from './components/AuthSection';
import PlaylistPanel from './components/PlaylistPanel';
import TransferResults from './components/TransferResults';

const API_BASE = '/api';

function App() {
  const [spotifyToken, setSpotifyToken] = useState(null);
  const [appleToken, setAppleToken] = useState(null);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState([]);
  const [applePlaylists, setApplePlaylists] = useState([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [transferDirection, setTransferDirection] = useState(null); // 'spotify-to-apple' | 'apple-to-spotify'
  const [transferring, setTransferring] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  // Handle Spotify OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('spotify_token');
    if (token) {
      setSpotifyToken(token);
      window.history.replaceState({}, '', '/');
    }
    const err = params.get('error');
    if (err) {
      setError(`Authentication failed: ${err}`);
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Fetch Spotify playlists when authenticated
  useEffect(() => {
    if (!spotifyToken) return;
    fetch(`${API_BASE}/spotify/playlists`, {
      headers: { Authorization: `Bearer ${spotifyToken}` }
    })
      .then(r => r.json())
      .then(setSpotifyPlaylists)
      .catch(err => setError('Failed to load Spotify playlists'));
  }, [spotifyToken]);

  // Fetch Apple Music playlists when authenticated
  useEffect(() => {
    if (!appleToken) return;
    fetch(`${API_BASE}/apple/playlists`, {
      headers: { 'Music-User-Token': appleToken }
    })
      .then(r => r.json())
      .then(setApplePlaylists)
      .catch(err => setError('Failed to load Apple Music playlists'));
  }, [appleToken]);

  const handleSpotifyLogin = async () => {
    const res = await fetch(`${API_BASE}/spotify/auth-url`);
    const { url } = await res.json();
    window.location.href = url;
  };

  const handleAppleLogin = async () => {
    try {
      // Get developer token from server
      const res = await fetch(`${API_BASE}/apple/token`);
      const { token: developerToken } = await res.json();

      // Configure MusicKit
      await window.MusicKit.configure({
        developerToken,
        app: {
          name: 'Playlist Transfer',
          build: '1.0.0'
        }
      });

      const music = window.MusicKit.getInstance();
      const userToken = await music.authorize();
      setAppleToken(userToken);
    } catch (err) {
      setError('Apple Music login failed. Make sure you have an active subscription.');
    }
  };

  const handleTransfer = async () => {
    if (!selectedPlaylist || !transferDirection) return;
    if (!spotifyToken || !appleToken) {
      setError('Please connect both Spotify and Apple Music first');
      return;
    }

    setTransferring(true);
    setResults(null);
    setError(null);

    try {
      const endpoint = transferDirection === 'spotify-to-apple'
        ? '/api/transfer/spotify-to-apple'
        : '/api/transfer/apple-to-spotify';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${spotifyToken}`,
          'Music-User-Token': appleToken
        },
        body: JSON.stringify({
          playlistId: selectedPlaylist.id,
          playlistName: selectedPlaylist.name
        })
      });

      const data = await res.json();
      if (data.success) {
        setResults(data);
      } else {
        setError(data.error || 'Transfer failed');
      }
    } catch (err) {
      setError('Transfer failed. Please try again.');
    } finally {
      setTransferring(false);
    }
  };

  const selectPlaylist = (playlist, direction) => {
    setSelectedPlaylist(playlist);
    setTransferDirection(direction);
    setResults(null);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Playlist Transfer</h1>
        <p>Move your playlists between Spotify and Apple Music</p>
      </header>

      <AuthSection
        spotifyConnected={!!spotifyToken}
        appleConnected={!!appleToken}
        onSpotifyLogin={handleSpotifyLogin}
        onAppleLogin={handleAppleLogin}
        onSpotifyLogout={() => { setSpotifyToken(null); setSpotifyPlaylists([]); }}
        onAppleLogout={() => { setAppleToken(null); setApplePlaylists([]); }}
      />

      {error && (
        <div className="results" style={{ borderColor: 'var(--apple-pink)' }}>
          <p style={{ color: 'var(--apple-pink)' }}>{error}</p>
          <button className="btn btn-outline" onClick={() => setError(null)} style={{ marginTop: '1rem' }}>
            Dismiss
          </button>
        </div>
      )}

      {(spotifyToken || appleToken) && (
        <div className="transfer-section">
          <PlaylistPanel
            title="Spotify"
            playlists={spotifyPlaylists}
            connected={!!spotifyToken}
            selectedId={transferDirection === 'spotify-to-apple' ? selectedPlaylist?.id : null}
            onSelect={(p) => selectPlaylist(p, 'spotify-to-apple')}
            accentColor="var(--spotify-green)"
          />

          <div className="transfer-arrow">
            <div className="arrow">⇄</div>
            <button
              className="btn btn-transfer"
              onClick={handleTransfer}
              disabled={!selectedPlaylist || transferring || !spotifyToken || !appleToken}
            >
              {transferring ? 'Transferring...' : 'Transfer'}
            </button>
            {selectedPlaylist && (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                {transferDirection === 'spotify-to-apple' ? 'Spotify → Apple' : 'Apple → Spotify'}
              </p>
            )}
          </div>

          <PlaylistPanel
            title="Apple Music"
            playlists={applePlaylists}
            connected={!!appleToken}
            selectedId={transferDirection === 'apple-to-spotify' ? selectedPlaylist?.id : null}
            onSelect={(p) => selectPlaylist(p, 'apple-to-spotify')}
            accentColor="var(--apple-pink)"
          />
        </div>
      )}

      {transferring && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Matching and transferring tracks... This may take a moment.</p>
        </div>
      )}

      {results && <TransferResults results={results} direction={transferDirection} />}
    </div>
  );
}

export default App;
