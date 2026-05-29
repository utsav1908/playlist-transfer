/**
 * Match tracks from one platform to another.
 * Strategy:
 * 1. Try ISRC code (most reliable - unique per recording)
 * 2. Fall back to title + artist search
 */
export async function matchTracks(sourceTracks, targetClient, targetPlatform) {
  const matched = [];
  const unmatched = [];

  for (const track of sourceTracks) {
    let targetId = null;

    // Strategy 1: Match by ISRC
    if (track.isrc) {
      try {
        const result = await targetClient.searchByISRC(track.isrc);
        if (result) {
          targetId = targetPlatform === 'spotify'
            ? result.uri
            : result.id;
        }
      } catch (err) {
        // ISRC search failed, try name search
      }
    }

    // Strategy 2: Search by name + artist
    if (!targetId) {
      try {
        const results = await targetClient.searchTrack(track.name, track.artist);
        if (results.length > 0) {
          const best = findBestMatch(track, results, targetPlatform);
          if (best) {
            targetId = targetPlatform === 'spotify'
              ? best.uri
              : best.id;
          }
        }
      } catch (err) {
        // Search failed
      }
    }

    if (targetId) {
      matched.push({ ...track, targetId });
    } else {
      unmatched.push(track);
    }

    // Rate limiting: small delay between requests
    await sleep(50);
  }

  return { matched, unmatched };
}

function findBestMatch(sourceTrack, candidates, platform) {
  const sourceName = normalize(sourceTrack.name);
  const sourceArtist = normalize(sourceTrack.artist);

  for (const candidate of candidates) {
    let candidateName, candidateArtist;

    if (platform === 'spotify') {
      candidateName = normalize(candidate.name);
      candidateArtist = normalize(candidate.artists.map(a => a.name).join(' '));
    } else {
      candidateName = normalize(candidate.attributes.name);
      candidateArtist = normalize(candidate.attributes.artistName);
    }

    // Check if name and artist are similar enough
    if (similarity(sourceName, candidateName) > 0.7 &&
        similarity(sourceArtist, candidateArtist) > 0.5) {
      return candidate;
    }
  }

  // If no good match, return first result as fallback if name matches well
  if (candidates.length > 0) {
    const first = candidates[0];
    const firstName = platform === 'spotify'
      ? normalize(first.name)
      : normalize(first.attributes.name);

    if (similarity(sourceName, firstName) > 0.8) {
      return first;
    }
  }

  return null;
}

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/\(feat\..*?\)/g, '')
    .replace(/\(ft\..*?\)/g, '')
    .replace(/\[.*?\]/g, '')
    .replace(/[^\w\s]/g, '')
    .trim();
}

function similarity(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;

  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;

  if (longer.length === 0) return 1;

  const distance = levenshtein(longer, shorter);
  return (longer.length - distance) / longer.length;
}

function levenshtein(a, b) {
  const matrix = [];

  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b[i - 1] === a[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
