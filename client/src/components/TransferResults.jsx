function TransferResults({ results, direction }) {
  const destination = direction === 'spotify-to-apple' ? 'Apple Music' : 'Spotify';
  const matchRate = Math.round((results.matched / results.totalTracks) * 100);

  return (
    <div className="results">
      <h3>✅ Transfer Complete!</h3>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
        Playlist created on {destination}
      </p>

      <div className="stats">
        <div className="stat">
          <div className="number">{results.totalTracks}</div>
          <div className="label">Total Tracks</div>
        </div>
        <div className="stat">
          <div className="number" style={{ color: 'var(--spotify-green)' }}>{results.matched}</div>
          <div className="label">Matched</div>
        </div>
        <div className="stat">
          <div className="number" style={{ color: results.unmatched.length > 0 ? 'var(--apple-pink)' : 'var(--text-secondary)' }}>
            {results.unmatched.length}
          </div>
          <div className="label">Not Found</div>
        </div>
        <div className="stat">
          <div className="number">{matchRate}%</div>
          <div className="label">Match Rate</div>
        </div>
      </div>

      {results.unmatched.length > 0 && (
        <div className="unmatched-list">
          <h4>Tracks not found on {destination}:</h4>
          <ul>
            {results.unmatched.map((track, i) => (
              <li key={i}>{track.name} — {track.artist}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default TransferResults;
