import dotenv from 'dotenv';
dotenv.config();

async function testTrackUrl() {
  const key = process.env.LASTFM_API_KEY;
  const artist = "Dominic Fike";
  const track = "Babydoll";
  
  const url = `https://ws.audioscrobbler.com/2.0/?method=track.getInfo&track=${encodeURIComponent(track)}&artist=${encodeURIComponent(artist)}&api_key=${key}&format=json`;
  const res = await fetch(url);
  const data = await res.json();
  
  console.log('Track URL from API:', data.track?.url);
  console.log('MBID from API:', data.track?.mbid);
}

testTrackUrl();
