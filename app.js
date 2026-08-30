/* ==========================================================================
   PULSE MUSIC PLAYER 3.0 — REAL MUSIC DISCOVERY & FULL-LENGTH STREAMING
   Full music streaming powered by zero-key YouTube audio + iTunes discovery.
   ========================================================================== */

/* ──────────────────────────────────────────────────────────────────────────
   UTILITIES
   ────────────────────────────────────────────────────────────────────────── */

function formatTime(secs) {
  if (!secs || isNaN(secs) || !isFinite(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function escapeHTML(str) {
  const d = document.createElement('div');
  d.textContent = String(str || '');
  return d.innerHTML;
}

function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

/* ──────────────────────────────────────────────────────────────────────────
   PROCEDURAL ARTWORK GENERATOR
   ────────────────────────────────────────────────────────────────────────── */

function createProceduralArtwork(title = '', artist = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 400; canvas.height = 400;
  const ctx = canvas.getContext('2d');
  let hash = 0;
  for (let i = 0; i < (title + artist).length; i++) {
    hash = (title + artist).charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 140) % 360;
  const bgGrad = ctx.createLinearGradient(0, 0, 400, 400);
  bgGrad.addColorStop(0, `hsl(${hue1}, 65%, 38%)`);
  bgGrad.addColorStop(0.6, `hsl(${hue2}, 55%, 18%)`);
  bgGrad.addColorStop(1, '#0d0d0f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 400, 400);
  ctx.save();
  ctx.translate(200, 200);
  for (let r = 150; r > 30; r -= 28) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${0.06 + r / 700})`; ctx.lineWidth = 1.2; ctx.stroke();
  }
  const orbGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 80);
  orbGrad.addColorStop(0, `hsl(${(hue1 + 180) % 360}, 75%, 65%)`); orbGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = orbGrad; ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = 'bold 60px system-ui';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12;
  ctx.fillText((title || 'P').charAt(0).toUpperCase(), 200, 200);
  return canvas.toDataURL('image/png');
}

/* ──────────────────────────────────────────────────────────────────────────
   MUSIC PROVIDER (FULL TRACK STREAMING)
   Searches YouTube & iTunes without API keys.
   ────────────────────────────────────────────────────────────────────────── */

class MusicProvider {
  constructor() {
    this._cache = new Map();
  }

  /* ── Search Full-Length Tracks ── */
  async search(query, limit = 20) {
    if (!query || !query.trim()) return [];
    const cacheKey = `search:${query.toLowerCase().trim()}:${limit}`;
    if (this._cache.has(cacheKey)) return this._cache.get(cacheKey);

    // 1. Try local backend YouTube full-track search API
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const results = data.results.slice(0, limit);
          this._cache.set(cacheKey, results);
          return results;
        }
      }
    } catch (e) {
      console.warn('Backend search unavailable, falling back to iTunes API');
    }

    // 2. Fallback: iTunes Search API
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}&country=IN`);
      if (res.ok) {
        const data = await res.json();
        const results = (data.results || []).map(item => ({
          id: `itunes-${item.trackId}`,
          title: item.trackName || 'Unknown Title',
          artist: item.artistName || 'Unknown Artist',
          album: item.collectionName || '',
          genre: item.primaryGenreName || 'Music',
          artwork: (item.artworkUrl100 || '').replace('100x100', '600x600'),
          duration: Math.round((item.trackTimeMillis || 210000) / 1000),
          previewUrl: item.previewUrl || null,
          provider: 'itunes',
          queryStr: `${item.trackName} ${item.artistName}`
        }));
        this._cache.set(cacheKey, results);
        return results;
      }
    } catch (e) {
      console.error('iTunes search fallback error:', e);
    }

    return [];
  }

  /* ── Resolve a track title to full YouTube Video ID ── */
  async resolveVideoId(track) {
    if (track.videoId) return track.videoId;

    const query = track.queryStr || `${track.title} ${track.artist}`;
    try {
      const res = await fetch(`/api/resolve?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.track && data.track.videoId) {
          track.videoId = data.track.videoId;
          if (data.track.duration) track.duration = data.track.duration;
          return data.track.videoId;
        }
      }
    } catch (e) {}

    return null;
  }

  /* ── Get Suggestions ── */
  async getSuggestions(query) {
    if (!query || !query.trim()) return [];
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=5`);
      if (res.ok) {
        const data = await res.json();
        return (data.results || []).map(r => `${r.trackName} ${r.artistName}`).slice(0, 5);
      }
    } catch { return []; }
    return [];
  }
}

/* ──────────────────────────────────────────────────────────────────────────
   SEARCH HISTORY MANAGER
   ────────────────────────────────────────────────────────────────────────── */

class SearchHistoryManager {
  constructor() { this._key = 'pulse_search_history_v3'; }
  get() { try { return JSON.parse(localStorage.getItem(this._key) || '[]'); } catch { return []; } }
  add(q) {
    const qs = q.trim(); if (!qs) return;
    let h = this.get().filter(x => x !== qs);
    h.unshift(qs);
    if (h.length > 20) h = h.slice(0, 20);
    localStorage.setItem(this._key, JSON.stringify(h));
  }
  remove(q) { localStorage.setItem(this._key, JSON.stringify(this.get().filter(x => x !== q))); }
  clear() { localStorage.removeItem(this._key); }
}

/* ──────────────────────────────────────────────────────────────────────────
   DISCOVERY SECTIONS CONFIG
   ────────────────────────────────────────────────────────────────────────── */

const DISCOVERY_SECTIONS = [
  { label: '🔥 Trending Hits 2025',     query: 'trending songs 2025' },
  { label: '🎤 Best of Arijit Singh',   query: 'arijit singh best songs' },
  { label: '🎵 Bollywood Top 50',       query: 'bollywood top songs 2025' },
  { label: '💜 Lofi & Chill Vibes',     query: 'lofi chill study beats' },
  { label: '🎸 Global Top Hits',        query: 'global top hits pop 2025' },
  { label: '❤️ Romantic Love Songs',    query: 'romantic love songs hindi' },
];

/* ──────────────────────────────────────────────────────────────────────────
   DEFAULT STARTER PLAYLIST (Full songs)
   ────────────────────────────────────────────────────────────────────────── */

const DEFAULT_PLAYLIST = [
  {
    id: 'yt-BddP6PYo2gs',
    videoId: 'BddP6PYo2gs',
    title: 'Kesariya',
    artist: 'Pritam, Arijit Singh',
    album: 'Brahmastra',
    duration: 268,
    provider: 'youtube',
    artwork: 'https://i.ytimg.com/vi/BddP6PYo2gs/hqdefault.jpg'
  },
  {
    id: 'yt-VAdGW7QDJiU',
    videoId: 'VAdGW7QDJiU',
    title: 'Chaleya',
    artist: 'Anirudh Ravichander, Arijit Singh',
    album: 'Jawan',
    duration: 200,
    provider: 'youtube',
    artwork: 'https://i.ytimg.com/vi/VAdGW7QDJiU/hqdefault.jpg'
  },
  {
    id: 'yt-jgZkrA8E5do',
    videoId: 'jgZkrA8E5do',
    title: 'Starboy',
    artist: 'The Weeknd ft. Daft Punk',
    album: 'Starboy',
    duration: 230,
    provider: 'youtube',
    artwork: 'https://i.ytimg.com/vi/jgZkrA8E5do/hqdefault.jpg'
  }
];

/* ──────────────────────────────────────────────────────────────────────────
   PULSE PLAYER 3.0 MAIN APPLICATION
   ────────────────────────────────────────────────────────────────────────── */

class PulsePlayer {
  constructor() {
    this.provider        = new MusicProvider();
    this.searchHistory   = new SearchHistoryManager();
    this.audio           = document.getElementById('audio-engine');

    this.playlist        = [...DEFAULT_PLAYLIST];
    this.currentIndex    = 0;
    this.currentTrack    = this.playlist[0] || null;
    this.isPlaying       = false;
    this.isShuffle       = false;
    this.repeatMode      = 0; // 0: off, 1: one, 2: all
    this.volume          = 0.8;
    this.isMuted         = false;
    this.prevVolume      = 0.8;

    this.favorites       = new Map();
    this.recentlyPlayed  = [];
    this.uploadedTracks  = [];

    this.currentView     = 'home';
    this.searchQuery     = '';
    this.theme           = 'dark';
    this.isDragging      = false;
    this.draggedId       = null;
    this.tooltipTimeout  = null;
    this._contextTrack   = null;
    this._contextQueueIdx= null;

    // YouTube Player State
    this.ytPlayer        = null;
    this.ytReady         = false;
    this.ytSyncInterval  = null;

    // Visualizer Canvas
    this.visualizerCanvas= document.getElementById('audio-visualizer-canvas');
    this.canvasCtx       = this.visualizerCanvas?.getContext('2d') || null;
    this.vizAnimId       = null;

    this.loadState();
    this.initDOM();
    this.applyTheme(this.theme);
    this.bindEvents();
    this.initTooltips();
    this.initContextMenu();
    this.initYouTubePlayer();

    // Initial UI render
    this.renderView('home');
    this.renderQueueList();
    this.updateBadges();
    this.updateVolumeUI();
    this.updateControlsUI();

    if (this.currentTrack) {
      this._updateTrackUI(this.currentTrack);
    }

    // Load Discovery Page
    this.loadHomePage();

    // Start Visualizer Loop
    this.startVisualizer();

    window.pulsePlayer = this;
  }

  /* ──────────────────────────────────────────────────────────────────────
     DOM INITIALIZATION
     ────────────────────────────────────────────────────────────────────── */

  initDOM() {
    const $ = id => document.getElementById(id);
    this.dom = {
      ambientBg: $('ambient-bg'),

      // Hero
      heroPlayer: $('hero-player'),
      heroArtwork: $('hero-artwork'),
      heroTitle: $('hero-title'),
      heroArtist: $('hero-artist'),
      heroAlbum: $('hero-album'),
      heroPlayBtn: $('hero-play-btn'),
      heroPlayIcon: $('hero-play-icon'),
      heroPlayText: $('hero-play-text'),
      heroFavBtn: $('hero-fav-btn'),
      btnHeroExpand: $('btn-hero-expand'),
      artworkLoadingOverlay: $('artwork-loading-overlay'),

      // Dock
      dockMetaArea: $('dock-meta-click-area'),
      dockArtwork: $('dock-artwork'),
      dockTitle: $('dock-title'),
      dockArtistText: $('dock-artist-text'),
      dockFavBtn: $('dock-fav-btn'),
      btnPlayPause: $('btn-play-pause'),
      dockPlayIcon: $('dock-play-icon'),
      btnPrev: $('btn-prev'),
      btnNext: $('btn-next'),
      btnShuffle: $('btn-shuffle'),
      btnRepeat: $('btn-repeat'),
      btnShufflePlay: $('btn-shuffle-play'),
      btnToggleExpand: $('btn-toggle-expand'),
      dockBuffering: $('dock-buffering'),
      providerBadge: $('provider-badge'),

      // Seek & Volume
      seekSlider: $('seek-slider'),
      seekFill: $('seek-fill'),
      currentTime: $('current-time'),
      totalDuration: $('total-duration'),
      volumeSlider: $('volume-slider'),
      volumeFill: $('volume-fill'),
      btnMute: $('btn-mute'),
      volumeIcon: $('volume-icon'),

      // Queue
      trackList: $('track-list'),
      emptyState: $('empty-state'),
      emptyStateMsg: $('empty-state-msg'),
      queueHeading: $('queue-heading'),
      queueCount: $('queue-count'),
      dropzone: $('dropzone'),

      // Search
      searchContainer: $('search-container'),
      searchInput: $('search-input'),
      searchClear: $('search-clear'),
      searchDropdown: $('search-dropdown'),
      searchSpinner: $('search-spinner'),

      // Upload
      fileInput: $('audio-file-input'),
      btnHeaderUpload: $('btn-header-upload'),
      btnSidebarUpload: $('btn-sidebar-upload'),
      btnEmptyUpload: $('btn-empty-upload'),

      // Sidebar
      sidebar: $('sidebar'),
      sidebarBackdrop: $('sidebar-backdrop'),
      btnToggleSidebar: $('btn-toggle-sidebar'),
      btnCloseSidebar: $('btn-close-sidebar'),
      navItems: document.querySelectorAll('.nav-item[data-view]'),

      // Badges
      badgeFavorites: $('badge-favorites'),
      badgeTotal: $('badge-total'),
      badgeUploaded: $('badge-uploaded'),

      // Expanded Player
      expandedView: $('expanded-player-view'),
      btnCloseExpanded: $('btn-close-expanded'),
      expandedArtwork: $('expanded-artwork'),
      expandedTitle: $('expanded-title'),
      expandedArtist: $('expanded-artist'),
      expandedSeekSlider: $('expanded-seek-slider'),
      expandedSeekFill: $('expanded-seek-fill'),
      expandedCurrentTime: $('expanded-current-time'),
      expandedTotalDuration: $('expanded-total-duration'),
      expandedBtnPlay: $('expanded-btn-play'),
      expandedPlayIcon: $('expanded-play-icon'),
      expandedBtnPrev: $('expanded-btn-prev'),
      expandedBtnNext: $('expanded-btn-next'),
      expandedBtnShuffle: $('expanded-btn-shuffle'),
      expandedBtnRepeat: $('expanded-btn-repeat'),
      expandedFavBtn: $('expanded-fav-btn'),
      expandedProviderBadge: $('expanded-provider-badge'),

      // Mobile
      mobileOverlay: $('mobile-player-overlay'),
      btnExpandMobile: $('btn-expand-mobile'),
      btnCollapseMobile: $('btn-collapse-mobile'),
      mobileArtwork: $('mobile-artwork'),
      mobileTitle: $('mobile-title'),
      mobileArtist: $('mobile-artist'),
      mobileSeekSlider: $('mobile-seek-slider'),
      mobileSeekFill: $('mobile-seek-fill'),
      mobileCurrentTime: $('mobile-current-time'),
      mobileTotalDuration: $('mobile-total-duration'),
      mobileBtnPlay: $('mobile-btn-play'),
      mobilePlayIcon: $('mobile-play-icon'),
      mobileBtnPrev: $('mobile-btn-prev'),
      mobileBtnNext: $('mobile-btn-next'),
      mobileBtnShuffle: $('mobile-btn-shuffle'),
      mobileBtnRepeat: $('mobile-btn-repeat'),
      mobileFavBtn: $('mobile-fav-btn'),
      mobileProviderBadge: $('mobile-provider-badge'),
      mobileTabHome: $('mobile-tab-home'),
      mobileTabSearch: $('mobile-tab-search'),
      mobileTabLibrary: $('mobile-tab-library'),

      // Settings Modal
      infoModal: $('info-modal'),
      btnSettings: $('btn-settings'),
      btnThemeToggle: $('btn-theme-toggle'),
      themeIcon: $('theme-icon'),
      btnCloseModal: $('btn-close-modal'),
      themeBtnLight: $('theme-btn-light'),
      themeBtnDark: $('theme-btn-dark'),
      themeBtnSystem: $('theme-btn-system'),

      // Misc
      macContextMenu: $('mac-context-menu'),
      macTooltip: $('mac-tooltip'),
      toastContainer: $('toast-container'),
      discoveryContent: $('discovery-content'),
      discoveryLoading: $('discovery-loading'),
      searchResultsPage: $('search-results-page'),
      searchResultsEmpty: $('search-results-empty'),
      searchResultsLoading: $('search-results-loading'),
      recentList: $('recent-list'),
      recentEmpty: $('recent-empty'),
      favoritesList: $('favorites-list'),
      favoritesEmpty: $('favorites-empty'),
      favCountLabel: $('fav-count-label'),
      libraryTrackList: $('library-track-list'),
      libraryEmpty: $('library-empty'),
      uploadedTrackList: $('uploaded-track-list'),
      uploadedEmpty: $('uploaded-empty'),
      btnLibraryUpload: $('btn-library-upload'),
      btnUploadedAction: $('btn-uploaded-action'),
    };
  }

  /* ──────────────────────────────────────────────────────────────────────
     YOUTUBE PLAYER ENGINE (ZERO-KEY FULL STREAMING)
     ────────────────────────────────────────────────────────────────────── */

  initYouTubePlayer() {
    const init = () => {
      if (typeof YT === 'undefined' || !YT.Player) {
        setTimeout(init, 200);
        return;
      }
      try {
        this.ytPlayer = new YT.Player('yt-player-slot', {
          height: '1',
          width: '1',
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin
          },
          events: {
            onReady: () => {
              this.ytReady = true;
              this.ytPlayer.setVolume(Math.round(this.volume * 100));
            },
            onStateChange: (e) => this._handleYTStateChange(e),
            onError: (e) => this._handleYTError(e)
          }
        });
      } catch (err) {
        console.error('YT.Player init failed:', err);
      }
    };

    if (window.YT && window.YT.Player) init();
    else window.onYouTubeIframeAPIReady = init;

    // Start progress update interval
    this.ytSyncInterval = setInterval(() => this._syncPlaybackProgress(), 300);
  }

  _handleYTStateChange(e) {
    // YT.PlayerState: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
    if (e.data === 1) {
      this.isPlaying = true;
      this.playUI();
      this._showBuffering(false);
      const dur = this.ytPlayer.getDuration();
      if (dur > 0 && this.currentTrack) {
        this.currentTrack.duration = Math.round(dur);
        const formatted = formatTime(dur);
        [this.dom.totalDuration, this.dom.expandedTotalDuration, this.dom.mobileTotalDuration]
          .forEach(el => { if (el) el.textContent = formatted; });
      }
    } else if (e.data === 2) {
      this.isPlaying = false;
      this.pauseUI();
    } else if (e.data === 3) {
      this._showBuffering(true);
    } else if (e.data === 0) {
      this.onTrackEnded();
    }
  }

  _handleYTError(e) {
    console.warn('YouTube playback error code:', e.data);
    this._showBuffering(false);
    this.showToast('Song unavailable on stream. Skipping to next...');
    setTimeout(() => this.nextTrack(), 1000);
  }

  _syncPlaybackProgress() {
    if (!this.isPlaying || !this.currentTrack) return;

    let cur = 0;
    let dur = this.currentTrack.duration || 0;

    if (this.currentTrack.provider === 'youtube' && this.ytPlayer && this.ytReady) {
      try {
        cur = this.ytPlayer.getCurrentTime() || 0;
        const ytDur = this.ytPlayer.getDuration() || 0;
        if (ytDur > 0) dur = ytDur;
      } catch {}
    } else if (this.audio && !this.audio.paused) {
      cur = this.audio.currentTime || 0;
      dur = this.audio.duration || dur;
    }

    if (dur <= 0) return;

    const pct = (cur / dur) * 100;
    const formatted = formatTime(cur);
    const durFormatted = formatTime(dur);

    [this.dom.seekSlider, this.dom.expandedSeekSlider, this.dom.mobileSeekSlider]
      .forEach(el => { if (el) el.value = pct; });
    [this.dom.seekFill, this.dom.expandedSeekFill, this.dom.mobileSeekFill]
      .forEach(el => { if (el) el.style.width = `${pct}%`; });
    [this.dom.currentTime, this.dom.expandedCurrentTime, this.dom.mobileCurrentTime]
      .forEach(el => { if (el) el.textContent = formatted; });
    [this.dom.totalDuration, this.dom.expandedTotalDuration, this.dom.mobileTotalDuration]
      .forEach(el => { if (el) el.textContent = durFormatted; });
  }

  /* ──────────────────────────────────────────────────────────────────────
     EVENT BINDING
     ────────────────────────────────────────────────────────────────────── */

  bindEvents() {
    const { dom } = this;

    /* Play / Pause */
    [dom.heroPlayBtn, dom.btnPlayPause, dom.expandedBtnPlay, dom.mobileBtnPlay]
      .forEach(b => b?.addEventListener('click', () => this.togglePlay()));

    /* Prev / Next */
    [dom.btnPrev, dom.expandedBtnPrev, dom.mobileBtnPrev]
      .forEach(b => b?.addEventListener('click', () => this.prevTrack()));
    [dom.btnNext, dom.expandedBtnNext, dom.mobileBtnNext]
      .forEach(b => b?.addEventListener('click', () => this.nextTrack()));

    /* Shuffle / Repeat */
    [dom.btnShuffle, dom.expandedBtnShuffle, dom.mobileBtnShuffle]
      .forEach(b => b?.addEventListener('click', () => this.toggleShuffle()));
    [dom.btnRepeat, dom.expandedBtnRepeat, dom.mobileBtnRepeat]
      .forEach(b => b?.addEventListener('click', () => this.toggleRepeat()));

    /* Shuffle Play All */
    dom.btnShufflePlay?.addEventListener('click', () => {
      if (this.playlist.length === 0) { this.showToast('Add songs to play'); return; }
      this.isShuffle = true; this.updateControlsUI();
      const r = Math.floor(Math.random() * this.playlist.length);
      this.loadTrack(r, true);
      this.showToast('Shuffle Play started');
    });

    /* Favorites */
    [dom.heroFavBtn, dom.dockFavBtn, dom.expandedFavBtn, dom.mobileFavBtn]
      .forEach(b => b?.addEventListener('click', () => this.toggleFavoriteCurrent()));

    /* Seek Sliders */
    const handleSeek = e => {
      const pct = parseFloat(e.target.value) / 100;
      this.seekToPercent(pct);
    };
    [dom.seekSlider, dom.expandedSeekSlider, dom.mobileSeekSlider]
      .forEach(el => el?.addEventListener('input', handleSeek));

    /* Volume */
    dom.volumeSlider?.addEventListener('input', e => this.setVolume(parseFloat(e.target.value)));
    dom.btnMute?.addEventListener('click', () => this.toggleMute());

    /* Search */
    const debouncedSearch  = debounce(q => this._execSearch(q), 400);
    const debouncedSuggest = debounce(q => this._showSuggestions(q), 250);

    dom.searchInput?.addEventListener('input', e => {
      const q = e.target.value;
      this.searchQuery = q.trim();
      dom.searchClear.hidden = !q;
      if (q.trim().length >= 2) {
        this._showSearchSpinner(true);
        debouncedSuggest(q);
        debouncedSearch(q.trim());
      } else {
        this._showSearchSpinner(false);
        q ? null : this._showSearchHistory();
      }
    });

    dom.searchInput?.addEventListener('focus', () => {
      if (!this.searchQuery) this._showSearchHistory();
    });

    dom.searchInput?.addEventListener('keydown', e => {
      if (e.key === 'Enter' && this.searchQuery.length >= 1) {
        dom.searchDropdown.hidden = true;
        this._execSearch(this.searchQuery, true);
      } else if (e.key === 'Escape') {
        dom.searchDropdown.hidden = true;
        dom.searchInput.blur();
      }
    });

    dom.searchClear?.addEventListener('click', () => {
      dom.searchInput.value = ''; this.searchQuery = '';
      dom.searchClear.hidden = true; dom.searchDropdown.hidden = true;
      this._showSearchSpinner(false);
      this.renderView('home');
    });

    document.addEventListener('click', e => {
      if (!dom.searchContainer?.contains(e.target)) dom.searchDropdown.hidden = true;
    });

    /* File Upload */
    const triggerUpload = () => dom.fileInput.click();
    [dom.btnHeaderUpload, dom.btnSidebarUpload, dom.btnEmptyUpload, dom.btnLibraryUpload, dom.btnUploadedAction]
      .forEach(b => b?.addEventListener('click', triggerUpload));
    dom.fileInput?.addEventListener('change', e => this.handleFileUpload(e.target.files));

    /* Drag & Drop (Files) */
    window.addEventListener('dragover', e => { e.preventDefault(); dom.dropzone?.classList.add('active'); });
    window.addEventListener('dragleave', e => { if (e.clientX <= 0 || e.clientY <= 0) dom.dropzone?.classList.remove('active'); });
    window.addEventListener('drop', e => {
      e.preventDefault(); dom.dropzone?.classList.remove('active');
      if (e.dataTransfer?.files?.length) this.handleFileUpload(e.dataTransfer.files);
    });

    /* Expanded Player */
    const toggleExp = () => this.toggleExpandedPlayer();
    dom.btnToggleExpand?.addEventListener('click', toggleExp);
    dom.btnHeroExpand?.addEventListener('click', toggleExp);
    dom.dockMetaArea?.addEventListener('click', e => {
      if (e.target.closest('#dock-fav-btn') || e.target.closest('#provider-badge')) return;
      toggleExp();
    });
    dom.btnCloseExpanded?.addEventListener('click', () => { dom.expandedView.hidden = true; });

    /* Sidebar / Nav */
    dom.navItems.forEach(item => {
      item.addEventListener('click', () => {
        dom.navItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        this.renderView(item.dataset.view);
        this.closeSidebar();
      });
    });

    dom.btnToggleSidebar?.addEventListener('click', () => this.openSidebar());
    dom.btnCloseSidebar?.addEventListener('click', () => this.closeSidebar());
    dom.sidebarBackdrop?.addEventListener('click', () => this.closeSidebar());

    /* Mobile */
    dom.mobileTabHome?.addEventListener('click', () => { this._setMobileTab('home'); this.renderView('home'); });
    dom.mobileTabSearch?.addEventListener('click', () => { this._setMobileTab('search'); dom.searchInput?.focus(); this.renderView('search'); });
    dom.mobileTabLibrary?.addEventListener('click', () => { this._setMobileTab('library'); this.renderView('library'); });
    dom.btnExpandMobile?.addEventListener('click', () => dom.mobileOverlay?.classList.add('open'));
    dom.btnCollapseMobile?.addEventListener('click', () => dom.mobileOverlay?.classList.remove('open'));

    /* Settings Modal */
    dom.btnSettings?.addEventListener('click', () => { dom.infoModal.hidden = false; });
    dom.btnCloseModal?.addEventListener('click', () => { dom.infoModal.hidden = true; });
    dom.infoModal?.addEventListener('click', e => { if (e.target === dom.infoModal) dom.infoModal.hidden = true; });

    /* Theme */
    dom.btnThemeToggle?.addEventListener('click', () => this.applyTheme(this.theme === 'dark' ? 'light' : 'dark'));
    dom.themeBtnLight?.addEventListener('click', () => this.applyTheme('light'));
    dom.themeBtnDark?.addEventListener('click', () => this.applyTheme('dark'));
    dom.themeBtnSystem?.addEventListener('click', () => this.applyTheme('system'));

    /* HTML Audio Events */
    this.audio.addEventListener('ended', () => this.onTrackEnded());
    this.audio.addEventListener('waiting', () => this._showBuffering(true));
    this.audio.addEventListener('canplay', () => this._showBuffering(false));
    this.audio.addEventListener('playing', () => { this._showBuffering(false); this.isPlaying = true; this.playUI(); });
    this.audio.addEventListener('pause', () => { this.isPlaying = false; this.pauseUI(); });

    /* Keyboard Shortcuts */
    window.addEventListener('keydown', e => {
      if (['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
      switch (e.code) {
        case 'Space':      e.preventDefault(); this.togglePlay(); break;
        case 'ArrowLeft':  e.preventDefault(); this.seekRelative(-5); break;
        case 'ArrowRight': e.preventDefault(); this.seekRelative(5); break;
        case 'ArrowUp':    e.preventDefault(); this.setVolume(Math.min(1, this.volume + 0.05)); break;
        case 'ArrowDown':  e.preventDefault(); this.setVolume(Math.max(0, this.volume - 0.05)); break;
        case 'KeyM': this.toggleMute(); break;
        case 'KeyF': this.toggleFavoriteCurrent(); break;
        case 'KeyS': this.toggleShuffle(); break;
        case 'KeyR': this.toggleRepeat(); break;
        case 'Escape':
          dom.infoModal.hidden = true; dom.macContextMenu.hidden = true;
          dom.expandedView.hidden = true; dom.searchDropdown.hidden = true;
          dom.mobileOverlay?.classList.remove('open'); break;
      }
    });
  }

  /* ──────────────────────────────────────────────────────────────────────
     VIEW ROUTING
     ────────────────────────────────────────────────────────────────────── */

  renderView(view) {
    this.currentView = view;
    ['home','search','recent','favorites','library','uploaded'].forEach(v => {
      const panel = document.getElementById(`view-${v}`);
      if (panel) {
        panel.classList.toggle('active', v === view);
      }
    });
    this.dom.navItems.forEach(i => i.classList.toggle('active', i.dataset.view === view));

    if (view === 'recent')    this.renderRecentlyPlayed();
    if (view === 'favorites') this.renderFavorites();
    if (view === 'library')   this.renderLibrary();
    if (view === 'uploaded')  this.renderUploaded();
  }

  /* ──────────────────────────────────────────────────────────────────────
     SEARCH (FULL-LENGTH MUSIC SEARCH)
     ────────────────────────────────────────────────────────────────────── */

  async _execSearch(query, addHistory = false) {
    if (!query || query.length < 1) return;
    if (addHistory) this.searchHistory.add(query);

    this.renderView('search');
    this._showSearchSpinner(true);
    this.dom.searchResultsLoading.hidden = false;
    this.dom.searchResultsEmpty.hidden = true;

    this.dom.searchResultsPage.querySelectorAll('.search-results-section,.top-result-card,.sr-top-wrap').forEach(el => el.remove());

    try {
      const [onlineResults, localMatches] = await Promise.all([
        this.provider.search(query, 20),
        Promise.resolve(this.playlist.filter(t =>
          t.provider === 'local' &&
          (t.title.toLowerCase().includes(query.toLowerCase()) ||
           t.artist.toLowerCase().includes(query.toLowerCase()))
        ))
      ]);

      this._showSearchSpinner(false);
      this.dom.searchResultsLoading.hidden = true;
      this.searchHistory.add(query);

      if (onlineResults.length === 0 && localMatches.length === 0) {
        this.dom.searchResultsEmpty.hidden = false;
        this.dom.searchResultsEmpty.querySelector('#search-results-empty-title').textContent = `No results for "${escapeHTML(query)}"`;
        this.dom.searchResultsEmpty.querySelector('#search-results-empty-msg').textContent = 'Try another song or artist name.';
        return;
      }

      // Top Result Card
      if (onlineResults.length > 0) {
        this._renderTopResult(onlineResults[0]);
      }

      // Online Songs Section
      if (onlineResults.length > 0) {
        const sect = this._buildTrackListSection('Full Songs', onlineResults, t => this.playTrackDirect(t));
        const refNode = this.dom.searchResultsPage.querySelector('.search-results-loading');
        this.dom.searchResultsPage.insertBefore(sect, refNode);
      }

      // Local Library Section
      if (localMatches.length > 0) {
        const sect = this._buildTrackListSection('From Your Library', localMatches, t => {
          const idx = this.playlist.findIndex(x => x.id === t.id);
          if (idx !== -1) this.loadTrack(idx, true);
        });
        const refNode = this.dom.searchResultsPage.querySelector('.search-results-loading');
        this.dom.searchResultsPage.insertBefore(sect, refNode);
      }

    } catch (err) {
      this._showSearchSpinner(false);
      this.dom.searchResultsLoading.hidden = true;
      this.dom.searchResultsEmpty.hidden = false;
    }
  }

  _renderTopResult(track) {
    const wrap = document.createElement('div');
    wrap.className = 'sr-top-wrap';
    wrap.innerHTML = `
      <div class="search-results-section-title">Top Result</div>
      <div class="top-result-card" id="top-result-card-inner">
        <div class="top-result-artwork">
          <img src="${escapeHTML(track.artwork)}" alt="" onerror="this.src=''">
        </div>
        <div class="top-result-meta">
          <div class="top-result-label">Full Song • ${track.durationFormatted || formatTime(track.duration)}</div>
          <div class="top-result-title">${escapeHTML(track.title)}</div>
          <div class="top-result-artist">${escapeHTML(track.artist)}${track.album ? ' · ' + escapeHTML(track.album) : ''}</div>
        </div>
        <button class="top-result-play-btn" aria-label="Play">
          <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </button>
      </div>
    `;
    wrap.querySelector('.top-result-card').addEventListener('click', () => this.playTrackDirect(track));
    const refNode = this.dom.searchResultsPage.querySelector('.search-results-loading');
    this.dom.searchResultsPage.insertBefore(wrap, refNode);
  }

  _buildTrackListSection(title, tracks, onPlay) {
    const sect = document.createElement('div');
    sect.className = 'search-results-section';
    sect.innerHTML = `<div class="search-results-section-title">${escapeHTML(title)}</div>`;

    tracks.forEach((track, i) => {
      const isFav = this.favorites.has(track.id);
      const artwork = track.artwork || createProceduralArtwork(track.title, track.artist);
      const isActive = this.currentTrack?.id === track.id;

      const row = document.createElement('div');
      row.className = `search-track-row${isActive ? ' active-row' : ''}`;
      row.innerHTML = `
        <div style="width:28px;text-align:center;font-size:12px;color:var(--text-tertiary);flex-shrink:0">
          <span class="track-num">${i + 1}</span>
          <span class="track-row-play-btn" style="display:none">
            <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </span>
        </div>
        <div class="search-track-artwork">
          <img src="${escapeHTML(artwork)}" alt="" onerror="this.style.opacity='0'">
        </div>
        <div class="search-track-meta">
          <div class="search-track-title">${escapeHTML(track.title)}</div>
          <div class="search-track-artist">${escapeHTML(track.artist)}${track.album ? ' · ' + escapeHTML(track.album) : ''}</div>
        </div>
        ${track.duration ? `<div class="search-track-duration">${track.durationFormatted || formatTime(track.duration)}</div>` : ''}
        <div style="flex-shrink:0;display:flex;align-items:center;gap:4px;opacity:0;transition:opacity .15s" class="row-actions">
          <button class="btn-icon btn-sm row-fav-btn${isFav ? ' active' : ''}" data-id="${escapeHTML(track.id)}" aria-label="Favorite">
            <svg viewBox="0 0 24 24" class="icon-fav" fill="${isFav ? 'var(--accent)' : 'none'}" stroke="${isFav ? 'var(--accent)' : 'currentColor'}" stroke-width="1.8">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
      `;

      row.addEventListener('mouseenter', () => {
        row.querySelector('.track-num').style.display = 'none';
        row.querySelector('.track-row-play-btn').style.display = 'flex';
        row.querySelector('.row-actions').style.opacity = '1';
      });
      row.addEventListener('mouseleave', () => {
        row.querySelector('.track-num').style.display = '';
        row.querySelector('.track-row-play-btn').style.display = 'none';
        row.querySelector('.row-actions').style.opacity = '0';
      });

      row.addEventListener('click', e => {
        if (e.target.closest('.row-fav-btn')) return;
        onPlay(track);
        sect.querySelectorAll('.search-track-row').forEach(r => r.classList.remove('active-row'));
        row.classList.add('active-row');
      });

      row.querySelector('.row-fav-btn')?.addEventListener('click', e => {
        e.stopPropagation();
        this.toggleFavorite(track.id, track);
        const btn = e.currentTarget;
        const isFavNow = this.favorites.has(track.id);
        btn.classList.toggle('active', isFavNow);
        btn.querySelector('svg').setAttribute('fill', isFavNow ? 'var(--accent)' : 'none');
        btn.querySelector('svg').setAttribute('stroke', isFavNow ? 'var(--accent)' : 'currentColor');
      });

      row.addEventListener('contextmenu', e => { e.preventDefault(); this._showContextMenu(e, track); });
      sect.appendChild(row);
    });

    return sect;
  }

  /* Autocomplete */
  async _showSuggestions(query) {
    const suggestions = await this.provider.getSuggestions(query);
    const dd = this.dom.searchDropdown;
    if (!query || suggestions.length === 0) { dd.hidden = true; return; }

    dd.innerHTML = `<div class="dropdown-section-title">Suggestions</div>` +
      suggestions.map(s => `
        <div class="dropdown-item" data-q="${escapeHTML(s)}">
          <svg viewBox="0 0 24 24" class="icon-sm" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span class="dropdown-item-text">${escapeHTML(s)}</span>
        </div>`).join('');

    dd.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', () => {
        const q = item.dataset.q;
        this.dom.searchInput.value = q; this.searchQuery = q;
        this.dom.searchClear.hidden = false;
        dd.hidden = true;
        this._execSearch(q, true);
      });
    });
    dd.hidden = false;
  }

  _showSearchHistory() {
    const history = this.searchHistory.get();
    const dd = this.dom.searchDropdown;
    if (history.length === 0) { dd.hidden = true; return; }

    dd.innerHTML = `<div class="dropdown-section-title">Recent Searches</div>` +
      history.map(q => `
        <div class="dropdown-item" data-q="${escapeHTML(q)}">
          <svg viewBox="0 0 24 24" class="icon-sm" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span class="dropdown-item-text">${escapeHTML(q)}</span>
          <button class="dropdown-history-remove" data-q="${escapeHTML(q)}" aria-label="Remove">
            <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>`).join('') +
      `<div class="dropdown-clear-all" id="dd-clear">Clear History</div>`;

    dd.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', e => {
        if (e.target.closest('.dropdown-history-remove')) return;
        const q = item.dataset.q;
        this.dom.searchInput.value = q; this.searchQuery = q;
        this.dom.searchClear.hidden = false;
        dd.hidden = true;
        this._execSearch(q);
      });
    });
    dd.querySelectorAll('.dropdown-history-remove').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        this.searchHistory.remove(btn.dataset.q);
        this._showSearchHistory();
      });
    });
    dd.querySelector('#dd-clear')?.addEventListener('click', () => {
      this.searchHistory.clear(); dd.hidden = true;
    });
    dd.hidden = false;
  }

  /* ──────────────────────────────────────────────────────────────────────
     DISCOVERY HOME PAGE
     ────────────────────────────────────────────────────────────────────── */

  async loadHomePage() {
    const content = this.dom.discoveryContent;
    if (this.dom.discoveryLoading) this.dom.discoveryLoading.hidden = false;

    content.querySelectorAll('.discovery-section').forEach(s => s.remove());

    // 1. Recently played
    if (this.recentlyPlayed.length > 0) {
      const sect = this._buildDiscoveryCards('Continue Listening', this.recentlyPlayed.slice(0, 10));
      content.appendChild(sect);
    }

    // 2. Favorites
    if (this.favorites.size > 0) {
      const sect = this._buildDiscoveryCards('Your Favorites', Array.from(this.favorites.values()).slice(0, 10));
      content.appendChild(sect);
    }

    if (this.dom.discoveryLoading) this.dom.discoveryLoading.hidden = true;

    // 3. Discovery Sections
    for (const { label, query } of DISCOVERY_SECTIONS) {
      try {
        const tracks = await this.provider.search(query, 10);
        if (tracks.length > 0) {
          const sect = this._buildDiscoveryCards(label, tracks);
          content.appendChild(sect);
        }
      } catch (err) {}
    }
  }

  _buildDiscoveryCards(title, tracks) {
    const sect = document.createElement('div');
    sect.className = 'discovery-section';
    sect.innerHTML = `
      <div class="discovery-section-header">
        <div class="discovery-section-title">${escapeHTML(title)}</div>
      </div>
    `;
    const row = document.createElement('div');
    row.className = 'disc-card-row';

    tracks.forEach(track => {
      const artwork = track.artwork || createProceduralArtwork(track.title, track.artist);
      const card = document.createElement('div');
      card.className = 'disc-card';
      card.innerHTML = `
        <div class="disc-card-artwork">
          <img src="${escapeHTML(artwork)}" alt="" onerror="this.style.opacity='.3'">
          <div class="disc-card-play-overlay">
            <div class="disc-card-play-btn">
              <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>
          </div>
        </div>
        <div class="disc-card-meta">
          <div class="disc-card-title">${escapeHTML(track.title)}</div>
          <div class="disc-card-artist">${escapeHTML(track.artist)}</div>
          ${track.duration ? `<div class="disc-card-duration">${track.durationFormatted || formatTime(track.duration)}</div>` : ''}
        </div>
      `;
      card.addEventListener('click', () => this.playTrackDirect(track));
      row.appendChild(card);
    });

    sect.appendChild(row);
    return sect;
  }

  /* ──────────────────────────────────────────────────────────────────────
     FULL-LENGTH PLAYBACK ENGINE
     ────────────────────────────────────────────────────────────────────── */

  async playTrackDirect(track) {
    if (!track) return;

    // Add to playlist queue
    const existing = this.playlist.findIndex(t => t.id === track.id || (t.videoId && t.videoId === track.videoId));
    if (existing !== -1) {
      this.currentIndex = existing;
    } else {
      const insertAt = this.currentIndex + 1;
      this.playlist.splice(insertAt, 0, track);
      this.currentIndex = insertAt;
    }

    this.currentTrack = this.playlist[this.currentIndex];
    this._updateTrackUI(this.currentTrack);
    this._addToRecentlyPlayed(this.currentTrack);
    this.renderQueueList();
    this.updateBadges();
    this.saveState();

    // 1. If Local / Uploaded Track
    if (track.provider === 'local' && track.src) {
      if (this.ytPlayer && this.ytReady) {
        try { this.ytPlayer.pauseVideo(); } catch {}
      }
      this.audio.src = track.src;
      this.audio.volume = this.isMuted ? 0 : this.volume;
      this.audio.play().then(() => {
        this.isPlaying = true;
        this.playUI();
      }).catch(() => this.pauseUI());
      this._setProviderBadge('local');
      return;
    }

    // 2. Stream Full Song via YouTube
    this._showBuffering(true);
    this._setProviderBadge('youtube');

    // Stop HTML audio if playing
    this.audio.pause();

    let videoId = track.videoId;
    if (!videoId) {
      this.showToast(`Loading full song "${track.title}"...`);
      videoId = await this.provider.resolveVideoId(track);
    }

    if (videoId && this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.loadVideoById({
          videoId: videoId,
          startSeconds: 0,
          suggestedQuality: 'small'
        });
        this.ytPlayer.setVolume(this.isMuted ? 0 : Math.round(this.volume * 100));
        this.ytPlayer.playVideo();
        this.isPlaying = true;
        this.playUI();
        this._showBuffering(false);
      } catch (err) {
        console.error('Error playing YT track:', err);
        this._showBuffering(false);
      }
    } else if (track.previewUrl) {
      // Fallback: Preview audio if YT not available
      this.audio.src = track.previewUrl;
      this.audio.volume = this.isMuted ? 0 : this.volume;
      this.audio.play().catch(() => {});
      this.isPlaying = true;
      this.playUI();
      this._showBuffering(false);
    }
  }

  loadTrack(index, autoPlay = true) {
    if (index < 0 || index >= this.playlist.length) return;
    this.currentIndex = index;
    const track = this.playlist[index];
    if (autoPlay) {
      this.playTrackDirect(track);
    } else {
      this.currentTrack = track;
      this._updateTrackUI(track);
      this.renderQueueList();
    }
  }

  play() {
    if (!this.currentTrack) {
      if (this.playlist.length > 0) this.loadTrack(0, true);
      return;
    }
    if (this.currentTrack.provider === 'youtube' && this.ytPlayer && this.ytReady) {
      try { this.ytPlayer.playVideo(); } catch {}
    } else if (this.audio) {
      this.audio.play().catch(() => {});
    }
    this.isPlaying = true;
    this.playUI();
  }

  pause() {
    if (this.currentTrack?.provider === 'youtube' && this.ytPlayer && this.ytReady) {
      try { this.ytPlayer.pauseVideo(); } catch {}
    }
    if (this.audio) {
      this.audio.pause();
    }
    this.isPlaying = false;
    this.pauseUI();
  }

  togglePlay() {
    if (!this.currentTrack) {
      if (this.playlist.length > 0) this.loadTrack(0, true);
      return;
    }
    if (this.isPlaying) this.pause();
    else this.play();
  }

  nextTrack() {
    if (this.playlist.length === 0) return;
    if (this.isShuffle && this.playlist.length > 1) {
      let r; do { r = Math.floor(Math.random() * this.playlist.length); } while (r === this.currentIndex);
      this.loadTrack(r, true);
    } else {
      this.loadTrack((this.currentIndex + 1) % this.playlist.length, true);
    }
  }

  prevTrack() {
    if (this.playlist.length === 0) return;
    this.loadTrack((this.currentIndex - 1 + this.playlist.length) % this.playlist.length, true);
  }

  onTrackEnded() {
    if (this.repeatMode === 1) {
      this.seekToPercent(0);
      this.play();
    } else if (this.repeatMode === 2 || this.currentIndex < this.playlist.length - 1 || this.isShuffle) {
      this.nextTrack();
    } else {
      this.pause();
    }
  }

  seekToPercent(pct) {
    const dur = this.currentTrack?.duration || 0;
    if (dur <= 0) return;
    const targetSeconds = pct * dur;

    if (this.currentTrack?.provider === 'youtube' && this.ytPlayer && this.ytReady) {
      try { this.ytPlayer.seekTo(targetSeconds, true); } catch {}
    } else if (this.audio) {
      this.audio.currentTime = targetSeconds;
    }
    this._syncPlaybackProgress();
  }

  seekRelative(sec) {
    const dur = this.currentTrack?.duration || 0;
    if (dur <= 0) return;

    let cur = 0;
    if (this.currentTrack?.provider === 'youtube' && this.ytPlayer && this.ytReady) {
      try { cur = this.ytPlayer.getCurrentTime() || 0; } catch {}
    } else if (this.audio) {
      cur = this.audio.currentTime || 0;
    }

    const next = Math.max(0, Math.min(dur, cur + sec));
    this.seekToPercent(next / dur);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.volume === 0) this.isMuted = true;
    else this.isMuted = false;

    if (this.ytPlayer && this.ytReady) {
      try { this.ytPlayer.setVolume(this.isMuted ? 0 : Math.round(this.volume * 100)); } catch {}
    }
    if (this.audio) {
      this.audio.volume = this.isMuted ? 0 : this.volume;
    }

    this.updateVolumeUI();
    this.saveState();
  }

  toggleMute() {
    if (this.isMuted) {
      this.isMuted = false;
      this.volume = this.prevVolume > 0 ? this.prevVolume : 0.8;
    } else {
      this.prevVolume = this.volume;
      this.isMuted = true;
    }
    this.setVolume(this.isMuted ? 0 : this.volume);
    this.showToast(this.isMuted ? 'Muted' : 'Unmuted');
  }

  updateVolumeUI() {
    const v = this.isMuted ? 0 : this.volume;
    if (this.dom.volumeSlider) this.dom.volumeSlider.value = v;
    if (this.dom.volumeFill) this.dom.volumeFill.style.width = `${v * 100}%`;
    if (this.dom.volumeIcon) {
      if (v === 0 || this.isMuted) this.dom.volumeIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15" stroke="currentColor" stroke-width="1.8"/><line x1="17" y1="9" x2="23" y2="15" stroke="currentColor" stroke-width="1.8"/>`;
      else if (v < 0.5) this.dom.volumeIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>`;
      else this.dom.volumeIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>`;
    }
  }

  toggleShuffle() {
    this.isShuffle = !this.isShuffle;
    this.updateControlsUI();
    this.saveState();
    this.showToast(`Shuffle ${this.isShuffle ? 'On' : 'Off'}`);
  }

  toggleRepeat() {
    this.repeatMode = (this.repeatMode + 1) % 3;
    this.updateControlsUI();
    this.saveState();
    this.showToast(`Repeat: ${['Off', 'One', 'All'][this.repeatMode]}`);
  }

  updateControlsUI() {
    [this.dom.btnShuffle, this.dom.expandedBtnShuffle, this.dom.mobileBtnShuffle]
      .forEach(b => b?.classList.toggle('active', this.isShuffle));
    const on = this.repeatMode > 0;
    [this.dom.btnRepeat, this.dom.expandedBtnRepeat, this.dom.mobileBtnRepeat]
      .forEach(b => { if (b) { b.classList.toggle('active', on); b.classList.toggle('repeat-one', this.repeatMode === 1); } });
  }

  /* ──────────────────────────────────────────────────────────────────────
     FAVORITES & UPLOAD
     ────────────────────────────────────────────────────────────────────── */

  toggleFavoriteCurrent() {
    if (this.currentTrack) this.toggleFavorite(this.currentTrack.id, this.currentTrack);
  }

  toggleFavorite(id, trackObj = null) {
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      this.showToast('Removed from Favorites');
    } else {
      const track = trackObj || this.playlist.find(t => t.id === id) || this.currentTrack;
      if (track) this.favorites.set(id, { ...track });
      this.showToast('Added to Favorites ♥');
    }
    const isFav = this.favorites.has(id);
    if (this.currentTrack?.id === id) {
      [this.dom.heroFavBtn, this.dom.dockFavBtn, this.dom.expandedFavBtn, this.dom.mobileFavBtn]
        .forEach(b => b?.classList.toggle('active', isFav));
    }
    this.updateBadges();
    this.saveState();
    if (this.currentView === 'favorites') this.renderFavorites();
  }

  handleFileUpload(files) {
    if (!files || files.length === 0) return;
    let added = 0;
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('audio/')) return;
      const src = URL.createObjectURL(file);
      let title = file.name.replace(/\.[^/.]+$/, '');
      let artist = 'Unknown Artist', album = 'Uploaded';
      const match = title.match(/^(.+?)\s*[-–]\s*(.+)$/);
      if (match) { artist = match[1].trim(); title = match[2].trim(); }
      const track = {
        id: `uploaded-${generateId()}`,
        title, artist, album, duration: 200, provider: 'local',
        src, artwork: createProceduralArtwork(title, artist), isUploaded: true,
      };
      this.playlist.push(track);
      this.uploadedTracks.push(track);
      added++;
    });
    if (added > 0) {
      this.showToast(`Added ${added} track${added > 1 ? 's' : ''}`);
      this.updateBadges();
      this.renderQueueList();
      this.saveState();
    }
  }

  /* ──────────────────────────────────────────────────────────────────────
     QUEUE LIST & SIDE VIEWS
     ────────────────────────────────────────────────────────────────────── */

  renderQueueList() {
    const list = this.dom.trackList;
    if (!list) return;
    if (this.dom.emptyState) this.dom.emptyState.hidden = this.playlist.length > 0;
    list.innerHTML = '';

    this.playlist.forEach((track, i) => {
      const isActive = i === this.currentIndex;
      const isFav = this.favorites.has(track.id);
      const artwork = track.artwork || createProceduralArtwork(track.title, track.artist);
      const row = document.createElement('div');
      row.className = `track-row${isActive ? ' active' : ''}`;
      row.dataset.id = track.id;
      row.draggable = true;
      row.innerHTML = `
        <div class="track-num-col">
          ${isActive && this.isPlaying
            ? `<svg viewBox="0 0 24 24" width="14" height="14" fill="var(--accent)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`
            : `<span class="track-num-text">${i + 1}</span>
               <span class="track-play-inline" style="display:none"><svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><polygon points="5 3 19 12 5 21 5 3"/></svg></span>`}
        </div>
        <div class="track-info-col">
          <div class="track-row-artwork"><img src="${escapeHTML(artwork)}" alt="" onerror="this.style.opacity='0'"></div>
          <div class="track-text">
            <div class="track-title">${escapeHTML(track.title)}</div>
            <div class="track-artist">${escapeHTML(track.artist)}</div>
          </div>
        </div>
        <div class="track-album-col">${escapeHTML(track.album || 'Full Song')}</div>
        <div class="track-duration-col">${track.durationFormatted || formatTime(track.duration)}</div>
        <div class="track-actions-col">
          <button class="btn-icon btn-sm btn-fav-row${isFav ? ' active' : ''}" data-id="${escapeHTML(track.id)}" aria-label="Favorite">
            <svg viewBox="0 0 24 24" class="icon-fav" fill="${isFav ? 'var(--accent)' : 'none'}" stroke="${isFav ? 'var(--accent)' : 'currentColor'}" stroke-width="1.8">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
      `;

      row.addEventListener('mouseenter', () => {
        const numEl = row.querySelector('.track-num-text');
        const playEl = row.querySelector('.track-play-inline');
        if (numEl) numEl.style.display = 'none';
        if (playEl) playEl.style.display = 'flex';
      });
      row.addEventListener('mouseleave', () => {
        const numEl = row.querySelector('.track-num-text');
        const playEl = row.querySelector('.track-play-inline');
        if (numEl) numEl.style.display = '';
        if (playEl) playEl.style.display = 'none';
      });

      row.addEventListener('click', e => {
        if (e.target.closest('.btn-fav-row')) return;
        this.loadTrack(i, true);
      });
      row.querySelector('.btn-fav-row')?.addEventListener('click', e => {
        e.stopPropagation();
        this.toggleFavorite(track.id, track);
      });
      row.addEventListener('contextmenu', e => { e.preventDefault(); this._showContextMenu(e, track, i); });
      this._bindDragEvents(row, track.id);
      list.appendChild(row);
    });
  }

  renderRecentlyPlayed() {
    const list = this.dom.recentList, empty = this.dom.recentEmpty;
    if (!list) return;
    list.innerHTML = '';
    if (this.recentlyPlayed.length === 0) { if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    this.recentlyPlayed.slice(0, 50).forEach((track, i) => {
      list.appendChild(this._buildSimpleRow(track, i, () => this.playTrackDirect(track)));
    });
  }

  renderFavorites() {
    const list = this.dom.favoritesList, empty = this.dom.favoritesEmpty, label = this.dom.favCountLabel;
    if (!list) return;
    list.innerHTML = '';
    const favArr = Array.from(this.favorites.values());
    if (label) label.textContent = `${favArr.length} track${favArr.length !== 1 ? 's' : ''} saved`;
    if (favArr.length === 0) { if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    favArr.forEach((track, i) => {
      list.appendChild(this._buildSimpleRow(track, i, () => this.playTrackDirect(track)));
    });
  }

  renderLibrary() {
    const list = this.dom.libraryTrackList, empty = this.dom.libraryEmpty;
    if (!list) return;
    list.innerHTML = '';
    const local = this.playlist.filter(t => t.provider === 'local');
    if (local.length === 0) { if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    local.forEach((track, i) => {
      const idx = this.playlist.indexOf(track);
      list.appendChild(this._buildSimpleRow(track, i, () => this.loadTrack(idx, true)));
    });
  }

  renderUploaded() {
    const list = this.dom.uploadedTrackList, empty = this.dom.uploadedEmpty;
    if (!list) return;
    list.innerHTML = '';
    const up = this.playlist.filter(t => t.isUploaded);
    if (up.length === 0) { if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    up.forEach((track, i) => {
      const idx = this.playlist.indexOf(track);
      list.appendChild(this._buildSimpleRow(track, i, () => this.loadTrack(idx, true)));
    });
  }

  _buildSimpleRow(track, i, onClick) {
    const row = document.createElement('div');
    row.className = `track-row${this.currentTrack?.id === track.id ? ' active' : ''}`;
    const artwork = track.artwork || createProceduralArtwork(track.title, track.artist);
    const isFav = this.favorites.has(track.id);
    row.innerHTML = `
      <div class="track-num-col">
        <span class="track-num-text">${i + 1}</span>
        <span class="track-play-inline" style="display:none"><svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><polygon points="5 3 19 12 5 21 5 3"/></svg></span>
      </div>
      <div class="track-info-col">
        <div class="track-row-artwork"><img src="${escapeHTML(artwork)}" alt="" onerror="this.style.opacity='0'"></div>
        <div class="track-text">
          <div class="track-title">${escapeHTML(track.title)}</div>
          <div class="track-artist">${escapeHTML(track.artist)}</div>
        </div>
      </div>
      <div class="track-album-col">${escapeHTML(track.album || 'Full Song')}</div>
      <div class="track-duration-col">${track.durationFormatted || formatTime(track.duration)}</div>
      <div class="track-actions-col">
        <button class="btn-icon btn-sm btn-fav-row${isFav ? ' active' : ''}" aria-label="Favorite">
          <svg viewBox="0 0 24 24" class="icon-fav" fill="${isFav ? 'var(--accent)' : 'none'}" stroke="${isFav ? 'var(--accent)' : 'currentColor'}" stroke-width="1.8">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      </div>
    `;
    row.addEventListener('mouseenter', () => {
      const n = row.querySelector('.track-num-text'), p = row.querySelector('.track-play-inline');
      if (n) n.style.display = 'none'; if (p) p.style.display = 'flex';
    });
    row.addEventListener('mouseleave', () => {
      const n = row.querySelector('.track-num-text'), p = row.querySelector('.track-play-inline');
      if (n) n.style.display = ''; if (p) p.style.display = 'none';
    });
    row.addEventListener('click', e => { if (e.target.closest('.btn-fav-row')) return; onClick(); });
    row.querySelector('.btn-fav-row')?.addEventListener('click', e => { e.stopPropagation(); this.toggleFavorite(track.id, track); });
    return row;
  }

  _bindDragEvents(row, trackId) {
    row.addEventListener('dragstart', e => {
      this.draggedId = trackId; row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      document.querySelectorAll('.track-row.drag-over').forEach(r => r.classList.remove('drag-over'));
    });
    row.addEventListener('dragover', e => { e.preventDefault(); if (this.draggedId !== trackId) row.classList.add('drag-over'); });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', e => {
      e.preventDefault(); row.classList.remove('drag-over');
      if (!this.draggedId || this.draggedId === trackId) return;
      const fi = this.playlist.findIndex(t => t.id === this.draggedId);
      const ti = this.playlist.findIndex(t => t.id === trackId);
      if (fi === -1 || ti === -1) return;
      const [m] = this.playlist.splice(fi, 1);
      this.playlist.splice(ti, 0, m);
      if (this.currentIndex === fi) this.currentIndex = ti;
      else if (this.currentIndex > fi && this.currentIndex <= ti) this.currentIndex--;
      else if (this.currentIndex < fi && this.currentIndex >= ti) this.currentIndex++;
      this.renderQueueList(); this.saveState();
    });
  }

  /* ──────────────────────────────────────────────────────────────────────
     CONTEXT MENU
     ────────────────────────────────────────────────────────────────────── */

  initContextMenu() {
    const menu = this.dom.macContextMenu;
    if (!menu) return;
    document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.hidden = true; });
    menu.querySelectorAll('.context-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        const track = this._contextTrack;
        const qIdx = this._contextQueueIdx;
        menu.hidden = true;
        if (!track) return;

        if (action === 'ctx-play-now') {
          this.playTrackDirect(track);
        } else if (action === 'ctx-play-next') {
          const idx = this.playlist.findIndex(t => t.id === track.id);
          if (idx !== -1 && idx !== this.currentIndex + 1) {
            const [m] = this.playlist.splice(idx, 1);
            this.playlist.splice(Math.min(this.currentIndex + 1, this.playlist.length), 0, m);
            this.renderQueueList();
            this.showToast(`"${track.title}" plays next`);
          }
        } else if (action === 'ctx-add-queue') {
          if (!this.playlist.find(t => t.id === track.id)) {
            this.playlist.push(track); this.renderQueueList();
            this.showToast(`Added to queue`);
          } else this.showToast('Already in queue');
        } else if (action === 'ctx-fav') {
          this.toggleFavorite(track.id, track);
        } else if (action === 'ctx-copy-title') {
          navigator.clipboard.writeText(`${track.title} - ${track.artist}`).catch(() => {});
          this.showToast('Copied!');
        } else if (action === 'ctx-delete') {
          const idx = this.playlist.findIndex(t => t.id === track.id);
          if (idx !== -1) {
            this.playlist.splice(idx, 1);
            if (this.currentIndex >= idx && this.currentIndex > 0) this.currentIndex--;
            this.renderQueueList(); this.updateBadges();
            this.showToast('Removed from queue');
          }
        }
      });
    });
  }

  _showContextMenu(e, track, queueIndex = null) {
    this._contextTrack = track; this._contextQueueIdx = queueIndex;
    const menu = this.dom.macContextMenu;
    menu.hidden = false;
    let left = e.clientX, top = e.clientY;
    if (left + 200 > window.innerWidth) left = window.innerWidth - 210;
    if (top + 240 > window.innerHeight) top = window.innerHeight - 250;
    menu.style.left = `${left}px`; menu.style.top = `${top}px`;
  }

  /* ──────────────────────────────────────────────────────────────────────
     PLAY / PAUSE UI STATE
     ────────────────────────────────────────────────────────────────────── */

  playUI() {
    this.isPlaying = true;
    this.dom.heroPlayer?.classList.add('playing');
    if (this.dom.heroPlayText) this.dom.heroPlayText.textContent = 'Pause';
    const pauseSVG = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
    [this.dom.heroPlayIcon, this.dom.dockPlayIcon, this.dom.expandedPlayIcon, this.dom.mobilePlayIcon]
      .forEach(el => { if (el) el.innerHTML = pauseSVG; });
    this.renderQueueList();
  }

  pauseUI() {
    this.isPlaying = false;
    this.dom.heroPlayer?.classList.remove('playing');
    if (this.dom.heroPlayText) this.dom.heroPlayText.textContent = 'Play';
    const playSVG = `<polygon points="5 3 19 12 5 21 5 3"/>`;
    [this.dom.heroPlayIcon, this.dom.dockPlayIcon, this.dom.expandedPlayIcon, this.dom.mobilePlayIcon]
      .forEach(el => { if (el) el.innerHTML = playSVG; });
    this.renderQueueList();
  }

  toggleExpandedPlayer() {
    const hidden = this.dom.expandedView?.hidden;
    if (this.dom.expandedView) this.dom.expandedView.hidden = !hidden;
    if (!hidden) return;
    if (this.currentTrack) {
      const artwork = this.currentTrack.artwork || createProceduralArtwork(this.currentTrack.title, this.currentTrack.artist);
      if (this.dom.expandedArtwork) this.dom.expandedArtwork.src = artwork;
      if (this.dom.expandedTitle) this.dom.expandedTitle.textContent = this.currentTrack.title;
      if (this.dom.expandedArtist) this.dom.expandedArtist.textContent = `${this.currentTrack.artist} · ${this.currentTrack.album || 'Single'}`;
      if (this.dom.expandedFavBtn) this.dom.expandedFavBtn.classList.toggle('active', this.favorites.has(this.currentTrack.id));
    }
  }

  _updateTrackUI(track) {
    if (!track) return;
    const artwork = track.artwork || createProceduralArtwork(track.title, track.artist);

    // Hero
    if (this.dom.heroArtwork) this.dom.heroArtwork.src = artwork;
    if (this.dom.heroTitle)   this.dom.heroTitle.textContent   = track.title;
    if (this.dom.heroArtist)  this.dom.heroArtist.textContent  = track.artist;
    if (this.dom.heroAlbum)   this.dom.heroAlbum.textContent   = track.album || 'Full Song';
    if (this.dom.ambientBg)   this.dom.ambientBg.style.backgroundImage = `url(${artwork})`;

    // Dock
    if (this.dom.dockArtwork)    this.dom.dockArtwork.src             = artwork;
    if (this.dom.dockTitle)      this.dom.dockTitle.textContent        = track.title;
    if (this.dom.dockArtistText) this.dom.dockArtistText.textContent   = track.artist;

    // Mobile
    if (this.dom.mobileArtwork) this.dom.mobileArtwork.src    = artwork;
    if (this.dom.mobileTitle)   this.dom.mobileTitle.textContent = track.title;
    if (this.dom.mobileArtist)  this.dom.mobileArtist.textContent = `${track.artist}${track.album ? ' · ' + track.album : ''}`;

    // Favorite state
    const isFav = this.favorites.has(track.id);
    [this.dom.heroFavBtn, this.dom.dockFavBtn, this.dom.expandedFavBtn, this.dom.mobileFavBtn]
      .forEach(b => b?.classList.toggle('active', isFav));

    // Duration
    if (track.duration) {
      const d = track.durationFormatted || formatTime(track.duration);
      [this.dom.totalDuration, this.dom.expandedTotalDuration, this.dom.mobileTotalDuration]
        .forEach(el => { if (el) el.textContent = d; });
    }
  }

  _setProviderBadge(provider) {
    const badge = this.dom.providerBadge;
    if (!badge) return;
    if (provider === 'youtube') {
      badge.hidden = false;
      badge.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" width="11" height="11"><polygon points="5 3 19 12 5 21 5 3"/></svg> Full Song Stream`;
    } else {
      badge.hidden = false;
      badge.innerHTML = `Local Track`;
    }
  }

  _showBuffering(on) {
    if (this.dom.dockBuffering) this.dom.dockBuffering.hidden = !on;
    if (this.dom.artworkLoadingOverlay) this.dom.artworkLoadingOverlay.hidden = !on;
  }

  _showSearchSpinner(on) {
    if (this.dom.searchSpinner) this.dom.searchSpinner.hidden = !on;
  }

  _addToRecentlyPlayed(track) {
    this.recentlyPlayed = this.recentlyPlayed.filter(t => t.id !== track.id);
    this.recentlyPlayed.unshift({ ...track });
    if (this.recentlyPlayed.length > 30) this.recentlyPlayed = this.recentlyPlayed.slice(0, 30);
    this.saveState();
  }

  /* ──────────────────────────────────────────────────────────────────────
     DYNAMIC SPECTRUM VISUALIZER
     ────────────────────────────────────────────────────────────────────── */

  startVisualizer() {
    if (!this.visualizerCanvas || !this.canvasCtx) return;
    const canvas = this.visualizerCanvas;
    const ctx = this.canvasCtx;

    let phase = 0;
    const draw = () => {
      this.vizAnimId = requestAnimationFrame(draw);
      const w = canvas.offsetWidth || 200;
      const h = canvas.offsetHeight || 56;
      canvas.width = w; canvas.height = h;
      ctx.clearRect(0, 0, w, h);

      if (!this.isPlaying) return;

      phase += 0.08;
      const bars = 18;
      const bw = (w / bars) - 2;

      for (let i = 0; i < bars; i++) {
        const freq = (i / bars) * Math.PI * 2;
        const sinVal = Math.sin(freq + phase) * 0.5 + 0.5;
        const cosVal = Math.cos(freq * 1.5 - phase * 0.8) * 0.3 + 0.7;
        const barHeight = Math.max(4, sinVal * cosVal * (h * 0.85));

        const g = ctx.createLinearGradient(0, h, 0, h - barHeight);
        g.addColorStop(0, 'rgba(250, 35, 59, 0.2)');
        g.addColorStop(1, 'rgba(250, 35, 59, 0.9)');

        ctx.fillStyle = g;
        ctx.fillRect(i * (bw + 2), h - barHeight, bw, barHeight);
      }
    };
    draw();
  }

  /* ──────────────────────────────────────────────────────────────────────
     UI HELPERS & STATE
     ────────────────────────────────────────────────────────────────────── */

  updateBadges() {
    const total    = this.playlist.length;
    const uploaded = this.playlist.filter(t => t.isUploaded).length;
    const favs     = this.favorites.size;
    if (this.dom.badgeTotal)     this.dom.badgeTotal.textContent     = total;
    if (this.dom.badgeUploaded)  this.dom.badgeUploaded.textContent  = uploaded;
    if (this.dom.badgeFavorites) this.dom.badgeFavorites.textContent = favs;
    if (this.dom.queueCount)     this.dom.queueCount.textContent     = `${total} song${total !== 1 ? 's' : ''}`;
  }

  applyTheme(name) {
    this.theme = name;
    let actual = name;
    if (name === 'system') actual = window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = actual;
    if (this.dom.themeBtnLight)  this.dom.themeBtnLight.classList.toggle('active', name === 'light');
    if (this.dom.themeBtnDark)   this.dom.themeBtnDark.classList.toggle('active', name === 'dark');
    if (this.dom.themeBtnSystem) this.dom.themeBtnSystem.classList.toggle('active', name === 'system');
    if (this.dom.themeIcon) {
      this.dom.themeIcon.innerHTML = actual === 'light'
        ? `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`
        : `<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>`;
    }
    this.saveState();
  }

  _setMobileTab(tab) {
    if (this.dom.mobileTabHome)    this.dom.mobileTabHome.classList.toggle('active', tab === 'home');
    if (this.dom.mobileTabSearch)  this.dom.mobileTabSearch.classList.toggle('active', tab === 'search');
    if (this.dom.mobileTabLibrary) this.dom.mobileTabLibrary.classList.toggle('active', tab === 'library');
  }

  openSidebar() {
    this.dom.sidebar?.classList.add('open');
    this.dom.sidebarBackdrop?.classList.add('visible');
  }
  closeSidebar() {
    this.dom.sidebar?.classList.remove('open');
    this.dom.sidebarBackdrop?.classList.remove('visible');
  }

  showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    this.dom.toastContainer?.appendChild(t);
    setTimeout(() => { t.classList.add('fade-out'); setTimeout(() => t.remove(), 200); }, 2800);
  }

  initTooltips() {
    const tip = this.dom.macTooltip; if (!tip) return;
    document.addEventListener('mouseover', e => {
      const target = e.target.closest('[data-tooltip]');
      if (!target) { tip.hidden = true; clearTimeout(this.tooltipTimeout); return; }
      clearTimeout(this.tooltipTimeout);
      this.tooltipTimeout = setTimeout(() => {
        tip.textContent = target.dataset.tooltip; tip.hidden = false;
        const r = target.getBoundingClientRect(), tr = tip.getBoundingClientRect();
        let top = r.top - tr.height - 6; if (top < 8) top = r.bottom + 6;
        let left = r.left + r.width / 2 - tr.width / 2;
        left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, left));
        tip.style.top = `${top}px`; tip.style.left = `${left}px`;
      }, 300);
    });
    document.addEventListener('mouseout', e => { if (e.target.closest('[data-tooltip]')) { clearTimeout(this.tooltipTimeout); tip.hidden = true; } });
  }

  saveState() {
    try {
      localStorage.setItem('pulse3_full_state_v3', JSON.stringify({
        currentIndex: this.currentIndex,
        isShuffle:    this.isShuffle,
        repeatMode:   this.repeatMode,
        volume:       this.volume,
        isMuted:      this.isMuted,
        theme:        this.theme,
        favorites:    Array.from(this.favorites.entries()),
        recentlyPlayed: this.recentlyPlayed.slice(0, 30),
      }));
    } catch {}
  }

  loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem('pulse3_full_state_v3') || '{}');
      this.isShuffle      = saved.isShuffle  ?? false;
      this.repeatMode     = saved.repeatMode ?? 0;
      this.volume         = saved.volume     ?? 0.8;
      this.isMuted        = saved.isMuted    ?? false;
      this.theme          = saved.theme      ?? 'dark';
      this.favorites      = new Map(saved.favorites || []);
      this.recentlyPlayed = saved.recentlyPlayed || [];
      this.currentIndex   = saved.currentIndex ?? 0;
    } catch {}
  }
}

/* ──────────────────────────────────────────────────────────────────────
   BOOTSTRAP
   ────────────────────────────────────────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {
  window.pulsePlayer = new PulsePlayer();
});
