import axios from "axios";

const LASTFM_BASE = "https://ws.audioscrobbler.com/2.0/";

function getApiKey() {
  const key = process.env.LASTFM_API_KEY;
  if (!key) throw new Error("LASTFM_API_KEY is not set");
  return key;
}

export interface LastFmTrack {
  name: string;
  artist: string;
  url: string;
  image: string; // largest available image URL
  mbid?: string;
}

/**
 * Search tracks by tag (mood). Returns up to `limit` tracks.
 */
export async function getTracksByTag(tag: string, limit = 5): Promise<LastFmTrack[]> {
  const res = await axios.get(LASTFM_BASE, {
    params: {
      method: "tag.gettoptracks",
      tag,
      api_key: getApiKey(),
      format: "json",
      limit,
    },
  });

  const tracks: any[] = res.data?.tracks?.track ?? [];
  const enriched = await Promise.all(
    tracks.slice(0, limit).map((t) => enrichTrack(t.name, typeof t.artist === "string" ? t.artist : t.artist?.name ?? ""))
  );
  return enriched.filter((t): t is LastFmTrack => t !== null && !!t.image);
}

/**
 * Search tracks by free-text query. Returns up to `limit` tracks.
 */
export async function searchTracks(query: string, limit = 5): Promise<LastFmTrack[]> {
  const res = await axios.get(LASTFM_BASE, {
    params: {
      method: "track.search",
      track: query,
      api_key: getApiKey(),
      format: "json",
      limit,
    },
  });

  const tracks: any[] = res.data?.results?.trackmatches?.track ?? [];
  // Enrich with album art via track.getInfo
  const enriched = await Promise.all(
    tracks.slice(0, limit).map((t) => enrichTrack(t.name, t.artist))
  );
  return enriched.filter((t): t is LastFmTrack => t !== null && !!t.image);
}

/**
 * Get full track info including album art.
 */
async function enrichTrack(trackName: string, artistName: string): Promise<LastFmTrack | null> {
  try {
    const res = await axios.get(LASTFM_BASE, {
      params: {
        method: "track.getInfo",
        track: trackName,
        artist: artistName,
        api_key: getApiKey(),
        format: "json",
      },
    });
    const track = res.data?.track;
    if (!track) return null;
    return mapTrackInfo(track);
  } catch {
    return null;
  }
}

function mapTrack(t: any): LastFmTrack {
  const images: any[] = t.image ?? [];
  const image = getBestImage(images);
  return {
    name: t.name,
    artist: typeof t.artist === "string" ? t.artist : t.artist?.name ?? "",
    url: t.url,
    image,
    mbid: t.mbid,
  };
}

function mapTrackInfo(t: any): LastFmTrack {
  const images: any[] = t.album?.image ?? t.image ?? [];
  const image = getBestImage(images);
  return {
    name: t.name,
    artist: typeof t.artist === "string" ? t.artist : t.artist?.name ?? "",
    url: t.url,
    image,
    mbid: t.mbid,
  };
}

function getBestImage(images: any[]): string {
  const priority = ["extralarge", "large", "medium", "small"];
  for (const size of priority) {
    const found = images.find((img) => img.size === size && img["#text"]);
    if (found) return found["#text"];
  }
  return images.find((img) => img["#text"])?.["#text"] ?? "";
}

/**
 * Validate the API key with a lightweight ping.
 */
export async function validateApiKey(): Promise<boolean> {
  try {
    const res = await axios.get(LASTFM_BASE, {
      params: {
        method: "tag.gettoptracks",
        tag: "pop",
        api_key: getApiKey(),
        format: "json",
        limit: 1,
      },
    });
    return !!res.data?.tracks;
  } catch {
    return false;
  }
}
