import dotenv from 'dotenv';
dotenv.config();

async function testLastFmKey() {
  const key = process.env.LASTFM_API_KEY;
  console.log('Testing Last.fm key:', key);
  
  const response = await fetch(`https://ws.audioscrobbler.com/2.0/?method=tag.gettoptracks&tag=pop&api_key=${key}&format=json&limit=1`);

  if (response.ok) {
    const data = await response.json();
    const track = data.tracks?.track?.[0];
    if (track) {
      console.log('Testing enrichment for:', track.name, 'by', track.artist?.name);
      const infoRes = await fetch(`https://ws.audioscrobbler.com/2.0/?method=track.getInfo&track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(track.artist.name)}&api_key=${key}&format=json`);
      const infoData = await infoRes.json();
      console.log('Enriched Images:', JSON.stringify(infoData.track?.album?.image || infoData.track?.image, null, 2));
    }
  } else {
    console.log('Last.fm Key is INVALID (HTTP error)');
    const error = await response.text();
    console.log('Error:', error);
  }
}

testLastFmKey();
