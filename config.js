/* ==========================================================================
   PULSE 3.0 - CONFIGURATION
   ========================================================================== */

const PulseConfig = {
  // YouTube Data API v3 key - stored in localStorage, never hardcoded
  get YOUTUBE_API_KEY() {
    return localStorage.getItem('pulse_yt_api_key') || '';
  },
  set YOUTUBE_API_KEY(key) {
    if (key && key.trim()) {
      localStorage.setItem('pulse_yt_api_key', key.trim());
    } else {
      localStorage.removeItem('pulse_yt_api_key');
    }
  },

  YOUTUBE_SEARCH_URL: 'https://www.googleapis.com/youtube/v3/search',
  YOUTUBE_VIDEOS_URL: 'https://www.googleapis.com/youtube/v3/videos',
  YOUTUBE_SUGGESTIONS_URL: 'https://suggestqueries.google.com/complete/search',

  // Number of results per search page
  SEARCH_MAX_RESULTS: 20,

  // Debounce delay for search input (ms)
  SEARCH_DEBOUNCE_MS: 400,

  // Max entries in search history
  SEARCH_HISTORY_MAX: 20,

  // Max recently played entries
  RECENTLY_PLAYED_MAX: 30,

  // Discovery home: curated queries for popular sections
  DISCOVERY_QUERIES: {
    trending:   'trending music 2025',
    popular:    'popular songs 2025',
    bollywood:  'bollywood hits 2025',
    lofi:       'lofi chill beats',
    hiphop:     'hip hop hits 2025',
    classics:   'classic rock hits',
  },

  VERSION: '3.0'
};
