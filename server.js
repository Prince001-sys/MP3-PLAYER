const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 8181;
const ROOT = path.resolve(__dirname);

// In-memory cache for instant responses
const cache = new Map();

// Helper: HTTP GET with timeout
function fetchText(targetUrl, headers = {}) {
  return new Promise((resolve, reject) => {
    const mod = targetUrl.startsWith('https') ? https : http;
    const req = mod.get(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        ...headers
      },
      timeout: 8000
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

// Scrape YouTube search results without any API key
async function searchYouTube(query) {
  const cacheKey = `yt:${query.toLowerCase().trim()}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const searchUrl = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query + ' song');
  const html = await fetchText(searchUrl);

  const results = [];
  try {
    // Look for ytInitialData JSON in HTML
    const match = html.match(/var ytInitialData = ({.*?});<\/script>/s) || html.match(/ytInitialData\s*=\s*({.+?});/s);
    if (match) {
      const data = JSON.parse(match[1]);
      const contents = data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];
      
      for (const item of contents) {
        const v = item.videoRenderer;
        if (!v || !v.videoId) continue;
        
        const title = v.title?.runs?.[0]?.text || '';
        const artist = v.ownerText?.runs?.[0]?.text || '';
        const durationText = v.lengthText?.simpleText || '3:30';
        const thumbs = v.thumbnail?.thumbnails || [];
        const artwork = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;
        
        // Convert duration string (e.g. "3:45" or "1:02:10") to seconds
        const parts = durationText.split(':').map(Number);
        let durationSec = 210;
        if (parts.length === 2) durationSec = parts[0] * 60 + parts[1];
        else if (parts.length === 3) durationSec = parts[0] * 3600 + parts[1] * 60 + parts[2];

        results.push({
          id: `yt-${v.videoId}`,
          videoId: v.videoId,
          title: title.replace(/\s*\(Official.*?\)/gi, '').replace(/\s*\[Official.*?\]/gi, '').replace(/\s*\|.*$/, '').trim(),
          artist: artist.replace(/ - Topic$/i, '').trim(),
          album: 'YouTube Music',
          artwork: artwork,
          duration: durationSec,
          durationFormatted: durationText,
          provider: 'youtube'
        });

        if (results.length >= 20) break;
      }
    }
  } catch (e) {
    console.error('Error parsing ytInitialData:', e.message);
  }

  // Fallback regex if ytInitialData parsing failed
  if (results.length === 0) {
    const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
    const ids = [...new Set(matches.map(m => m[1]))].slice(0, 10);
    for (const vid of ids) {
      results.push({
        id: `yt-${vid}`,
        videoId: vid,
        title: query,
        artist: 'Various Artists',
        album: 'YouTube Music',
        artwork: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        duration: 210,
        provider: 'youtube'
      });
    }
  }

  cache.set(cacheKey, results);
  return results;
}

// Quick resolve: find the best YouTube video ID for a track title & artist
async function resolveYouTubeVideo(query) {
  const cacheKey = `resolve:${query.toLowerCase().trim()}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const results = await searchYouTube(query);
  const best = results[0] || null;
  cache.set(cacheKey, best);
  return best;
}

// MIME types dictionary
const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css':  'text/css; charset=UTF-8',
  '.js':   'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg':  'image/svg+xml',
  '.mp3':  'audio/mpeg',
  '.m4a':  'audio/mp4',
  '.wav':  'audio/wav',
  '.ico':  'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // ── API: Search YouTube Full Songs ──
  if (pathname === '/api/search') {
    const q = parsedUrl.query.q || '';
    if (!q.trim()) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ results: [] }));
      return;
    }
    try {
      const results = await searchYouTube(q);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ results }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // ── API: Resolve YouTube Video ──
  if (pathname === '/api/resolve') {
    const q = parsedUrl.query.q || '';
    try {
      const track = await resolveYouTubeVideo(q);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ track }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // ── Static File Server ──
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') safePath = '/index.html';
  const filePath = path.join(ROOT, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Pulse 3.0 Server running on http://localhost:${PORT}`);
});
