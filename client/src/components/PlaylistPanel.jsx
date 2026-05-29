function PlaylistPanel({ title, playlists, connected, selectedId, onSelect, accentColor }) {
  if (!connected) {
    return (
      <div className="platform-panel">
        <h2 style={{ color: accentColor }}>{title}</h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
          Connect {title} to see your playlists
        </p>
      </div>
    );
  }

  return (
    <div className="platform-panel">
      <h2 style={{ color: accentColor }}>{title}</h2>
      {playlists.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
          Loading playlists...
        </p>
      ) : (
        <ul className="playlist-list">
          {playlists.map(playlist => (
            <li
              key={playlist.id}
              className={`playlist-item ${selectedId === playlist.id ? 'selected' : ''}`}
              onClick={() => onSelect(playlist)}
              style={selectedId === playlist.id ? { borderColor: accentColor } : {}}
            >
              {playlist.image ? (
                <img src={playlist.image} alt={playlist.name} />
              ) : (
                <div className="placeholder-img">♫</div>
              )}
              <div className="playlist-info">
                <h4>{playlist.name}</h4>
                <p>{playlist.trackCount} tracks{playlist.owner ? ` • ${playlist.owner}` : ''}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default PlaylistPanel;
