import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APPLE_API = 'https://api.music.apple.com/v1';

export class AppleMusicClient {
  constructor(musicUserToken) {
    this.musicUserToken = musicUserToken;
    this.developerToken = AppleMusicClient.generateDeveloperToken();
  }

  static generateDeveloperToken() {
    const privateKeyPath = process.env.APPLE_PRIVATE_KEY_PATH ||
      path.join(__dirname, '..', '..', 'AuthKey.p8');

    if (!fs.existsSync(privateKeyPath)) {
      throw new Error(
        'Apple Music private key not found. Download from Apple Developer portal and place at project root as AuthKey.p8'
      );
    }

    const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

    const token = jwt.sign({}, privateKey, {
      algorithm: 'ES256',
      expiresIn: '180d',
      issuer: process.env.APPLE_TEAM_ID,
      header: {
        alg: 'ES256',
        kid: process.env.APPLE_KEY_ID
      }
    });

    return token;
  }

  async request(endpoint, options = {}) {
    const res = await fetch(`${APPLE_API}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.developerToken}`,
        'Music-User-Token': this.musicUserToken,
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`Apple Music API error ${res.status}: ${error}`);
    }
    return res.json();
  }

  async getPlaylists() {
    const items = [];
    let url = '/me/library/playlists?limit=100';

    while (url) {
      const data = await this.request(url);
      if (data.data) {
        items.push(...data.data.map(p => ({
          id: p.id,
          name: p.attributes.name,
          description: p.attributes.description?.standard || '',
          trackCount: p.attributes.trackCount || 0,
          image: p.attributes.artwork?.url?.replace('{w}', '300').replace('{h}', '300') || null
        })));
      }
      url = data.next || null;
    }

    return items;
  }

  async getPlaylistTracks(playlistId) {
    const tracks = [];
    let url = `/me/library/playlists/${playlistId}/tracks?limit=100`;

    while (url) {
      const data = await this.request(url);
      if (data.data) {
        for (const item of data.data) {
          const attrs = item.attributes;
          tracks.push({
            name: attrs.name,
            artist: attrs.artistName,
            album: attrs.albumName,
            isrc: attrs.isrc || null,
            duration: attrs.durationInMillis,
            appleMusicId: item.id,
            catalogId: item.attributes?.playParams?.catalogId || null
          });
        }
      }
      url = data.next || null;
    }

    return tracks;
  }

  async searchTrack(name, artist) {
    const query = encodeURIComponent(`${name} ${artist}`);
    const data = await this.request(
      `/catalog/us/search?term=${query}&types=songs&limit=5`
    );
    return data.results?.songs?.data || [];
  }

  async searchByISRC(isrc) {
    const data = await this.request(
      `/catalog/us/songs?filter[isrc]=${isrc}`
    );
    return data.data?.[0] || null;
  }

  async createPlaylist(name, description, trackIds) {
    const body = {
      attributes: { name, description },
      relationships: {
        tracks: {
          data: trackIds.map(id => ({
            id,
            type: 'songs'
          }))
        }
      }
    };

    const data = await this.request('/me/library/playlists', {
      method: 'POST',
      body: JSON.stringify(body)
    });

    return data.data?.[0]?.id;
  }
}
