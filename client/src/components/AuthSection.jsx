function AuthSection({
  spotifyConnected,
  appleConnected,
  onSpotifyLogin,
  onAppleLogin,
  onSpotifyLogout,
  onAppleLogout
}) {
  return (
    <div className="auth-section">
      <div className="auth-card">
        <h3>🎵 Spotify</h3>
        <p className={`status ${spotifyConnected ? 'connected' : 'disconnected'}`}>
          {spotifyConnected ? '✓ Connected' : 'Not connected'}
        </p>
        {spotifyConnected ? (
          <button className="btn btn-outline" onClick={onSpotifyLogout}>
            Disconnect
          </button>
        ) : (
          <button className="btn btn-spotify" onClick={onSpotifyLogin}>
            Connect Spotify
          </button>
        )}
      </div>

      <div className="auth-card">
        <h3>🎵 Apple Music</h3>
        <p className={`status ${appleConnected ? 'connected' : 'disconnected'}`}>
          {appleConnected ? '✓ Connected' : 'Not connected'}
        </p>
        {appleConnected ? (
          <button className="btn btn-outline" onClick={onAppleLogout}>
            Disconnect
          </button>
        ) : (
          <button className="btn btn-apple" onClick={onAppleLogin}>
            Connect Apple Music
          </button>
        )}
      </div>
    </div>
  );
}

export default AuthSection;
