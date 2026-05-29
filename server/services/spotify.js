const SPOTIFY_API = 'https://api.spotify.com/v1';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';

export class SpotifyClient {
  constructor(accessToken) {
    this.token = accessToken;
  }

  static async exchangeCode(code) {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
      client_id: process.env.SPOTIFY_CLIENT_ID,
      client_secret: process.env.SPOTIFY_CLIENT_SECRET
    });

    const res = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });

    if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
    return res.json();
  }

  async request(endpoint, options = {}) {
    const res = await fetch(`${SPOTIFY_API}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`Spotify API error ${res.status}: ${error}`);
    }
    return res.json();
  }

  async getCurrentUser() {
    return this.request('/me');
  }

  async getPlaylists() {
    const items = [];
    let url = '/me/playlists?limit=50';

    while (url) {
      const data = await this.request(url);
      items.push(...data.items.map(p => ({
        id: p.id,
        name: p.name,
        description: p.description,
        trackCount: p.tracks.total,
        image: p.images?.[0]?.url,
        owner: p.owner.display_name
      })));
      url = data.next ? data.next.replace(SPOTIFY_API, '') : null;
    }

    return items;
  }

  async getPlaylistTracks(playlistId) {
    const tracks = [];
    let url = `/playlists/${playlistId}/tracks?limit=100`;

    while (url) {
      const data = await this.request(url);
      for (const item of data.items) {
        if (!item.track) continue;
        tracks.push({
          name: item.track.name,
          artist: item.track.artists.map(a => a.name).join(', '),
          album: item.track.album.name,
          isrc: item.track.external_ids?.isrc || null,
          duration: item.track.duration_ms,
          spotifyId: item.track.id,
          spotifyUri: item.track.uri
        });
      }
      url = data.next ? data.next.replace(SPOTIFY_API, '') : null;
    }

    return tracks;
  }

  async searchTrack(name, artist) {
    const query = encodeURIComponent(`track:${name} artist:${artist}`);
    const data = await this.request(`/search?q=${query}&type=track&limit=5`);
    return data.tracks.items;
  }

  async searchByISRC(isrc) {
    const data = await this.request(`/search?q=isrc:${isrc}&type=track&limit=1`);
    return data.tracks.items[0] || null;
  }

  async createPlaylist(userId, name, description, trackUris) {
    // Create the playlist
    const playlist = await this.request(`/users/${userId}/playlists`, {
      method: 'POST',
      body: JSON.stringify({ name, description, public: false })
    });

    // Add tracks in batches of 100
    for (let i = 0; i < trackUris.length; i += 100) {
      const batch = trackUris.slice(i, i + 100);
      await this.request(`/playlists/${playlist.id}/tracks`, {
        method: 'POST',
        body: JSON.stringify({ uris: batch })
      });
    }

    return playlist.id;
  }
}
