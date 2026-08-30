/* ==========================================================================
   PULSE MUSIC PLAYER - NATIVE macOS VERSION 2.0 ENGINE
   ========================================================================== */

/**
 * Procedural Dynamic Artwork Generator
 */
function createProceduralArtwork(title, artist, primaryColor = '#fa233b', secondaryColor = '#8e8e93') {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');

  let hash = 0;
  const str = (title + artist);
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 140) % 360;

  const grad1 = `hsl(${hue1}, 65%, 45%)`;
  const grad2 = `hsl(${hue2}, 55%, 25%)`;
  const grad3 = `hsl(${(hue1 + 180) % 360}, 75%, 65%)`;

  const bgGrad = ctx.createLinearGradient(0, 0, 400, 400);
  bgGrad.addColorStop(0, grad1);
  bgGrad.addColorStop(0.6, grad2);
  bgGrad.addColorStop(1, '#161618');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 400, 400);

  ctx.save();
  ctx.translate(200, 200);
  
  for (let r = 150; r > 30; r -= 30) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 + (r / 600)})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const orbGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 85);
  orbGrad.addColorStop(0, grad3);
  orbGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 85, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px -apple-system, SF Pro Display, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 10;
  const initial = title ? title.charAt(0).toUpperCase() : 'P';
  ctx.fillText(initial, 200, 200);

  return canvas.toDataURL('image/png');
}

/**
 * Web Audio Synthesizer Fallback Engine
 */
function createSynthesizedAudioDataURI(freqBase = 220) {
  const sampleRate = 44100;
  const duration = 24;
  const numSamples = sampleRate * duration;
  const buffer = new Float32Array(numSamples);

  const chords = [
    [220, 261.63, 329.63], // Am
    [174.61, 220, 261.63], // F
    [261.63, 329.63, 392],  // C
    [196, 246.94, 293.66]   // G
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const chordIndex = Math.floor((t / 6) % chords.length);
    const chord = chords[chordIndex];
    
    const arpNote = chord[Math.floor(t * 4) % chord.length];
    const env = Math.exp(-3 * ((t * 4) % 1));
    const sampleVal = Math.sin(2 * Math.PI * arpNote * t) * env * 0.2
                    + Math.sin(2 * Math.PI * (chord[0] / 2) * t) * 0.25;
    
    buffer[i] = Math.max(-1, Math.min(1, sampleVal * 0.25));
  }

  const wavBytes = createWavBytes(buffer, sampleRate);
  let binary = '';
  const bytes = new Uint8Array(wavBytes);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

function createWavBytes(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return buffer;
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * 6 Default Royalty-Free Sample Tracks
 */
const DEFAULT_PLAYLIST = [
  {
    id: 'sample-1',
    title: 'Midnight Cyber City',
    artist: 'Neon Wave',
    album: 'Synthwave Dreams',
    duration: 165,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    fallbackSrc: createSynthesizedAudioDataURI(220),
    artwork: createProceduralArtwork('Midnight Cyber City', 'Neon Wave', '#fa233b', '#8e8e93')
  },
  {
    id: 'sample-2',
    title: 'Electric Velocity',
    artist: 'Solaris',
    album: 'Cosmic Horizons',
    duration: 212,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    fallbackSrc: createSynthesizedAudioDataURI(261),
    artwork: createProceduralArtwork('Electric Velocity', 'Solaris', '#e63946', '#457b9d')
  },
  {
    id: 'sample-3',
    title: 'Lofi Chill Study Session',
    artist: 'Aura Collective',
    album: 'Midnight Coffee',
    duration: 180,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    fallbackSrc: createSynthesizedAudioDataURI(174),
    artwork: createProceduralArtwork('Lofi Chill Study', 'Aura Collective', '#2a9d8f', '#e76f51')
  },
  {
    id: 'sample-4',
    title: 'Starlight Symphony',
    artist: 'Celestial Sound',
    album: 'Ether Echoes',
    duration: 240,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    fallbackSrc: createSynthesizedAudioDataURI(293),
    artwork: createProceduralArtwork('Starlight Symphony', 'Celestial Sound', '#f4a261', '#e76f51')
  },
  {
    id: 'sample-5',
    title: 'Quantum Pulse',
    artist: 'Hyperdrive',
    album: 'Cybernetic Age',
    duration: 195,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    fallbackSrc: createSynthesizedAudioDataURI(329),
    artwork: createProceduralArtwork('Quantum Pulse', 'Hyperdrive', '#00b4d8', '#7209b7')
  },
  {
    id: 'sample-6',
    title: 'Velvet Sunset',
    artist: 'Prism Ambient',
    album: 'Golden Hour',
    duration: 210,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
    fallbackSrc: createSynthesizedAudioDataURI(196),
    artwork: createProceduralArtwork('Velvet Sunset', 'Prism Ambient', '#d88c9a', '#99c1b9')
  }
];

/**
 * Main Pulse Player Class - Version 2.0 Engine
 */
class PulsePlayer {
  constructor() {
    this.audio = document.getElementById('audio-engine');
    this.playlist = [...DEFAULT_PLAYLIST];
    this.currentIndex = 0;
    this.isPlaying = false;
    this.isShuffle = false;
    this.repeatMode = 0; // 0: Off, 1: Repeat One, 2: Repeat All
    this.volume = 0.8;
    this.isMuted = false;
    this.previousVolume = 0.8;
    this.favorites = new Set();
    this.recentlyPlayed = [];
    this.currentFilter = 'all';
    this.searchQuery = '';
    this.theme = 'dark';
    this.contextTargetTrackId = null;
    this.draggedTrackId = null;
    this.tooltipTimeout = null;

    // Web Audio Visualizer Context
    this.audioCtx = null;
    this.analyser = null;
    this.sourceNode = null;
    this.visualizerCanvas = document.getElementById('audio-visualizer-canvas');
    this.canvasCtx = this.visualizerCanvas ? this.visualizerCanvas.getContext('2d') : null;
    this.isVisualizerInit = false;

    // Load persisted state
    this.loadState();

    // DOM Elements Mapping
    this.initDOMElements();

    // Apply Theme
    this.applyTheme(this.theme);

    // Bind Event Listeners
    this.bindEvents();

    // Initialize Tooltip Engine
    this.initTooltipSystem();

    // Initialize Context Menu System
    this.initContextMenuSystem();

    // Render Initial UI
    this.renderTrackList();
    this.updateTrackCount();
    this.loadTrack(this.currentIndex, false);
    this.updateVolumeUI();
    this.updateControlsUI();
  }

  initDOMElements() {
    this.dom = {
      ambientBg: document.getElementById('ambient-bg'),
      heroPlayer: document.getElementById('hero-player'),
      heroArtwork: document.getElementById('hero-artwork'),
      heroTitle: document.getElementById('hero-title'),
      heroArtist: document.getElementById('hero-artist'),
      heroAlbum: document.getElementById('hero-album'),
      heroPlayBtn: document.getElementById('hero-play-btn'),
      heroPlayIcon: document.getElementById('hero-play-icon'),
      heroPlayText: document.getElementById('hero-play-text'),
      heroFavBtn: document.getElementById('hero-fav-btn'),
      btnHeroExpand: document.getElementById('btn-hero-expand'),

      dockMetaArea: document.getElementById('dock-meta-click-area'),
      dockArtwork: document.getElementById('dock-artwork'),
      dockTitle: document.getElementById('dock-title'),
      dockArtist: document.getElementById('dock-artist'),
      dockFavBtn: document.getElementById('dock-fav-btn'),
      dockPlayIcon: document.getElementById('dock-play-icon'),
      btnPlayPause: document.getElementById('btn-play-pause'),
      btnPrev: document.getElementById('btn-prev'),
      btnNext: document.getElementById('btn-next'),
      btnShuffle: document.getElementById('btn-shuffle'),
      btnRepeat: document.getElementById('btn-repeat'),
      repeatBadge: document.getElementById('repeat-badge'),
      btnShufflePlay: document.getElementById('btn-shuffle-play'),
      btnToggleExpand: document.getElementById('btn-toggle-expand'),

      seekSlider: document.getElementById('seek-slider'),
      seekFill: document.getElementById('seek-fill'),
      currentTime: document.getElementById('current-time'),
      totalDuration: document.getElementById('total-duration'),

      volumeSlider: document.getElementById('volume-slider'),
      volumeFill: document.getElementById('volume-fill'),
      btnMute: document.getElementById('btn-mute'),
      volumeIcon: document.getElementById('volume-icon'),

      trackList: document.getElementById('track-list'),
      emptyState: document.getElementById('empty-state'),
      emptyStateMsg: document.getElementById('empty-state-msg'),
      queueHeading: document.getElementById('queue-heading'),
      queueCount: document.getElementById('queue-count'),

      searchContainer: document.getElementById('search-container'),
      searchInput: document.getElementById('search-input'),
      searchClear: document.getElementById('search-clear'),
      searchResultsPanel: document.getElementById('search-results-panel'),

      fileInput: document.getElementById('audio-file-input'),
      btnHeaderUpload: document.getElementById('btn-header-upload'),
      btnSidebarUpload: document.getElementById('btn-sidebar-upload'),
      btnEmptyUpload: document.getElementById('btn-empty-upload'),
      dropzone: document.getElementById('dropzone'),

      sidebar: document.getElementById('sidebar'),
      sidebarBackdrop: document.getElementById('sidebar-backdrop'),
      btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
      btnCloseSidebar: document.getElementById('btn-close-sidebar'),

      navItems: document.querySelectorAll('.nav-item'),
      badgeFavorites: document.getElementById('badge-favorites'),
      badgeTotal: document.getElementById('badge-total'),
      badgeUploaded: document.getElementById('badge-uploaded'),

      expandedPlayerView: document.getElementById('expanded-player-view'),
      btnCloseExpanded: document.getElementById('btn-close-expanded'),
      expandedArtwork: document.getElementById('expanded-artwork'),
      expandedTitle: document.getElementById('expanded-title'),
      expandedArtist: document.getElementById('expanded-artist'),
      expandedSeekSlider: document.getElementById('expanded-seek-slider'),
      expandedSeekFill: document.getElementById('expanded-seek-fill'),
      expandedCurrentTime: document.getElementById('expanded-current-time'),
      expandedTotalDuration: document.getElementById('expanded-total-duration'),
      expandedBtnPlay: document.getElementById('expanded-btn-play'),
      expandedPlayIcon: document.getElementById('expanded-play-icon'),
      expandedBtnPrev: document.getElementById('expanded-btn-prev'),
      expandedBtnNext: document.getElementById('expanded-btn-next'),
      expandedBtnShuffle: document.getElementById('expanded-btn-shuffle'),
      expandedBtnRepeat: document.getElementById('expanded-btn-repeat'),
      expandedRepeatBadge: document.getElementById('expanded-repeat-badge'),
      expandedFavBtn: document.getElementById('expanded-fav-btn'),

      mobileOverlay: document.getElementById('mobile-player-overlay'),
      btnExpandMobile: document.getElementById('btn-expand-mobile'),
      btnCollapseMobile: document.getElementById('btn-collapse-mobile'),
      mobileArtwork: document.getElementById('mobile-artwork'),
      mobileTitle: document.getElementById('mobile-title'),
      mobileArtist: document.getElementById('mobile-artist'),
      mobileSeekSlider: document.getElementById('mobile-seek-slider'),
      mobileSeekFill: document.getElementById('mobile-seek-fill'),
      mobileCurrentTime: document.getElementById('mobile-current-time'),
      mobileTotalDuration: document.getElementById('mobile-total-duration'),
      mobileBtnPlay: document.getElementById('mobile-btn-play'),
      mobilePlayIcon: document.getElementById('mobile-play-icon'),
      mobileBtnPrev: document.getElementById('mobile-btn-prev'),
      mobileBtnNext: document.getElementById('mobile-btn-next'),
      mobileBtnShuffle: document.getElementById('mobile-btn-shuffle'),
      mobileBtnRepeat: document.getElementById('mobile-btn-repeat'),
      mobileRepeatBadge: document.getElementById('mobile-repeat-badge'),
      mobileFavBtn: document.getElementById('mobile-fav-btn'),

      mobileTabHome: document.getElementById('mobile-tab-home'),
      mobileTabLibrary: document.getElementById('mobile-tab-library'),
      mobileTabSearch: document.getElementById('mobile-tab-search'),

      infoModal: document.getElementById('info-modal'),
      btnSettings: document.getElementById('btn-settings'),
      btnThemeToggle: document.getElementById('btn-theme-toggle'),
      themeIcon: document.getElementById('theme-icon'),
      btnCloseModal: document.getElementById('btn-close-modal'),
      toastContainer: document.getElementById('toast-container'),
      macContextMenu: document.getElementById('mac-context-menu'),
      macTooltip: document.getElementById('mac-tooltip'),

      themeBtnLight: document.getElementById('theme-btn-light'),
      themeBtnDark: document.getElementById('theme-btn-dark'),
      themeBtnSystem: document.getElementById('theme-btn-system')
    };
  }

  bindEvents() {
    this.audio.addEventListener('timeupdate', () => this.onTimeUpdate());
    this.audio.addEventListener('loadedmetadata', () => this.onLoadedMetadata());
    this.audio.addEventListener('ended', () => this.onTrackEnded());
    this.audio.addEventListener('error', (e) => this.onAudioError(e));

    const togglePlay = () => this.togglePlay();
    this.dom.heroPlayBtn.addEventListener('click', togglePlay);
    this.dom.btnPlayPause.addEventListener('click', togglePlay);
    this.dom.expandedBtnPlay.addEventListener('click', togglePlay);
    this.dom.mobileBtnPlay.addEventListener('click', togglePlay);

    const prevTrack = () => this.prevTrack();
    this.dom.btnPrev.addEventListener('click', prevTrack);
    this.dom.expandedBtnPrev.addEventListener('click', prevTrack);
    this.dom.mobileBtnPrev.addEventListener('click', prevTrack);

    const nextTrack = () => this.nextTrack();
    this.dom.btnNext.addEventListener('click', nextTrack);
    this.dom.expandedBtnNext.addEventListener('click', nextTrack);
    this.dom.mobileBtnNext.addEventListener('click', nextTrack);

    const toggleShuffle = () => this.toggleShuffle();
    this.dom.btnShuffle.addEventListener('click', toggleShuffle);
    this.dom.expandedBtnShuffle.addEventListener('click', toggleShuffle);
    this.dom.mobileBtnShuffle.addEventListener('click', toggleShuffle);

    const toggleRepeat = () => this.toggleRepeat();
    this.dom.btnRepeat.addEventListener('click', toggleRepeat);
    this.dom.expandedBtnRepeat.addEventListener('click', toggleRepeat);
    this.dom.mobileBtnRepeat.addEventListener('click', toggleRepeat);

    if (this.dom.btnShufflePlay) {
      this.dom.btnShufflePlay.addEventListener('click', () => {
        this.isShuffle = true;
        this.updateControlsUI();
        this.nextTrack();
        this.showToast('Shuffle playback started');
      });
    }

    const toggleFav = () => this.toggleFavoriteCurrent();
    this.dom.heroFavBtn.addEventListener('click', toggleFav);
    this.dom.dockFavBtn.addEventListener('click', toggleFav);
    this.dom.expandedFavBtn.addEventListener('click', toggleFav);
    this.dom.mobileFavBtn.addEventListener('click', toggleFav);

    const handleSeekInput = (e) => {
      const val = parseFloat(e.target.value);
      if (this.audio.duration) {
        this.audio.currentTime = (val / 100) * this.audio.duration;
      }
      this.updateSeekUI();
    };
    this.dom.seekSlider.addEventListener('input', handleSeekInput);
    this.dom.expandedSeekSlider.addEventListener('input', handleSeekInput);
    this.dom.mobileSeekSlider.addEventListener('input', handleSeekInput);

    this.dom.volumeSlider.addEventListener('input', (e) => {
      this.setVolume(parseFloat(e.target.value));
    });
    this.dom.btnMute.addEventListener('click', () => this.toggleMute());

    // Search Input & Categorized Dropdown Engine
    this.dom.searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim().toLowerCase();
      this.dom.searchClear.hidden = !this.searchQuery;
      this.renderCategorizedSearch();
      this.renderTrackList();
    });
    this.dom.searchClear.addEventListener('click', () => {
      this.dom.searchInput.value = '';
      this.searchQuery = '';
      this.dom.searchClear.hidden = true;
      this.dom.searchResultsPanel.hidden = true;
      this.renderTrackList();
    });
    document.addEventListener('click', (e) => {
      if (!this.dom.searchContainer.contains(e.target)) {
        this.dom.searchResultsPanel.hidden = true;
      }
    });

    const triggerUpload = () => this.dom.fileInput.click();
    this.dom.btnHeaderUpload.addEventListener('click', triggerUpload);
    this.dom.btnSidebarUpload.addEventListener('click', triggerUpload);
    this.dom.btnEmptyUpload.addEventListener('click', triggerUpload);

    this.dom.fileInput.addEventListener('change', (e) => this.handleFileUpload(e.target.files));

    window.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dom.dropzone.classList.add('active');
    });
    window.addEventListener('dragleave', (e) => {
      if (e.clientX <= 0 || e.clientY <= 0) {
        this.dom.dropzone.classList.remove('active');
      }
    });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dom.dropzone.classList.remove('active');
      if (e.dataTransfer && e.dataTransfer.files.length) {
        this.handleFileUpload(e.dataTransfer.files);
      }
    });

    // Expandable Player Dock Toggle
    const toggleExpanded = () => this.toggleExpandedPlayer();
    this.dom.btnToggleExpand.addEventListener('click', toggleExpanded);
    this.dom.btnHeroExpand.addEventListener('click', toggleExpanded);
    this.dom.dockMetaArea.addEventListener('click', (e) => {
      if (!e.target.closest('#dock-fav-btn')) toggleExpanded();
    });
    this.dom.btnCloseExpanded.addEventListener('click', toggleExpanded);

    this.dom.navItems.forEach(item => {
      item.addEventListener('click', () => {
        this.dom.navItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        this.currentFilter = item.dataset.filter || 'all';
        this.renderTrackList();
        this.closeSidebar();
      });
    });

    if (this.dom.mobileTabHome) {
      this.dom.mobileTabHome.addEventListener('click', () => {
        this.setMobileTab('home');
        this.currentFilter = 'all';
        this.renderTrackList();
      });
    }
    if (this.dom.mobileTabLibrary) {
      this.dom.mobileTabLibrary.addEventListener('click', () => {
        this.setMobileTab('library');
        this.currentFilter = 'playlist';
        this.renderTrackList();
      });
    }
    if (this.dom.mobileTabSearch) {
      this.dom.mobileTabSearch.addEventListener('click', () => {
        this.setMobileTab('search');
        this.dom.searchInput.focus();
      });
    }

    this.dom.btnToggleSidebar.addEventListener('click', () => this.openSidebar());
    this.dom.btnCloseSidebar.addEventListener('click', () => this.closeSidebar());
    this.dom.sidebarBackdrop.addEventListener('click', () => this.closeSidebar());

    this.dom.btnExpandMobile.addEventListener('click', () => {
      this.dom.mobileOverlay.classList.add('open');
    });
    this.dom.btnCollapseMobile.addEventListener('click', () => {
      this.dom.mobileOverlay.classList.remove('open');
    });

    this.dom.btnSettings.addEventListener('click', () => {
      this.dom.infoModal.hidden = false;
    });
    this.dom.btnCloseModal.addEventListener('click', () => {
      this.dom.infoModal.hidden = true;
    });
    this.dom.infoModal.addEventListener('click', (e) => {
      if (e.target === this.dom.infoModal) this.dom.infoModal.hidden = true;
    });

    this.dom.btnThemeToggle.addEventListener('click', () => {
      const newTheme = this.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(newTheme);
    });

    if (this.dom.themeBtnLight) {
      this.dom.themeBtnLight.addEventListener('click', () => this.applyTheme('light'));
    }
    if (this.dom.themeBtnDark) {
      this.dom.themeBtnDark.addEventListener('click', () => this.applyTheme('dark'));
    }
    if (this.dom.themeBtnSystem) {
      this.dom.themeBtnSystem.addEventListener('click', () => this.applyTheme('system'));
    }

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.togglePlay();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.seekRelative(-5);
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.seekRelative(5);
          break;
        case 'ArrowUp':
          e.preventDefault();
          this.setVolume(Math.min(1, this.volume + 0.05));
          break;
        case 'ArrowDown':
          e.preventDefault();
          this.setVolume(Math.max(0, this.volume - 0.05));
          break;
        case 'KeyM':
          this.toggleMute();
          break;
        case 'KeyF':
          this.toggleFavoriteCurrent();
          break;
        case 'KeyS':
          this.toggleShuffle();
          break;
        case 'KeyR':
          this.toggleRepeat();
          break;
        case 'Escape':
          this.dom.infoModal.hidden = true;
          this.dom.macContextMenu.hidden = true;
          this.dom.expandedPlayerView.hidden = true;
          break;
      }
    });
  }

  initTooltipSystem() {
    const tooltip = this.dom.macTooltip;
    if (!tooltip) return;

    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('[data-tooltip]');
      if (!target) {
        tooltip.hidden = true;
        clearTimeout(this.tooltipTimeout);
        return;
      }

      const text = target.dataset.tooltip;
      if (!text) return;

      clearTimeout(this.tooltipTimeout);
      this.tooltipTimeout = setTimeout(() => {
        tooltip.textContent = text;
        tooltip.hidden = false;

        const rect = target.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();

        let top = rect.top - tooltipRect.height - 6;
        if (top < 10) top = rect.bottom + 6;

        let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
        left = Math.max(10, Math.min(window.innerWidth - tooltipRect.width - 10, left));

        tooltip.style.top = `${top}px`;
        tooltip.style.left = `${left}px`;
      }, 250);
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('[data-tooltip]')) {
        clearTimeout(this.tooltipTimeout);
        tooltip.hidden = true;
      }
    });
  }

  initContextMenuSystem() {
    const menu = this.dom.macContextMenu;
    if (!menu) return;

    document.addEventListener('contextmenu', (e) => {
      const trackRow = e.target.closest('.track-row');
      if (!trackRow) return;

      e.preventDefault();
      this.contextTargetTrackId = trackRow.dataset.id;
      
      menu.hidden = false;
      const rect = menu.getBoundingClientRect();
      let left = e.clientX;
      let top = e.clientY;

      if (left + rect.width > window.innerWidth) left = window.innerWidth - rect.width - 10;
      if (top + rect.height > window.innerHeight) top = window.innerHeight - rect.height - 10;

      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    });

    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target)) {
        menu.hidden = true;
      }
    });

    menu.querySelectorAll('.context-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const action = item.dataset.action;
        const trackId = this.contextTargetTrackId;
        menu.hidden = true;
        if (!trackId) return;

        const trackIndex = this.playlist.findIndex(t => t.id === trackId);
        const track = this.playlist[trackIndex];

        if (action === 'ctx-play-next' && trackIndex !== -1) {
          if (trackIndex !== this.currentIndex + 1) {
            const [movedTrack] = this.playlist.splice(trackIndex, 1);
            this.playlist.splice(this.currentIndex + 1, 0, movedTrack);
            this.renderTrackList();
            this.showToast(`"${track.title}" queued next`);
          }
        } else if (action === 'ctx-fav') {
          this.toggleFavorite(trackId);
        } else if (action === 'ctx-copy-title' && track) {
          navigator.clipboard.writeText(`${track.title} - ${track.artist}`);
          this.showToast('Copied to clipboard');
        } else if (action === 'ctx-delete') {
          this.deleteTrack(trackId);
        }
      });
    });
  }

  toggleExpandedPlayer() {
    const isHidden = this.dom.expandedPlayerView.hidden;
    this.dom.expandedPlayerView.hidden = !isHidden;
    if (isHidden) {
      this.updateExpandedUI();
    }
  }

  updateExpandedUI() {
    const track = this.playlist[this.currentIndex];
    if (!track) return;

    this.dom.expandedArtwork.src = track.artwork;
    this.dom.expandedTitle.textContent = track.title;
    this.dom.expandedArtist.textContent = `${track.artist} • ${track.album || 'Single'}`;
    const isFav = this.favorites.has(track.id);
    this.dom.expandedFavBtn.classList.toggle('active', isFav);
  }

  renderCategorizedSearch() {
    const query = this.searchQuery;
    const panel = this.dom.searchResultsPanel;
    if (!query) {
      panel.hidden = true;
      return;
    }

    const songs = this.playlist.filter(t => t.title.toLowerCase().includes(query));
    const artists = this.playlist.filter(t => t.artist.toLowerCase().includes(query));
    const albums = this.playlist.filter(t => (t.album || '').toLowerCase().includes(query));

    if (songs.length === 0 && artists.length === 0 && albums.length === 0) {
      panel.innerHTML = `<div class="search-item-sub" style="padding:12px;text-align:center;">No results matching "${this.escapeHTML(query)}"</div>`;
      panel.hidden = false;
      return;
    }

    let html = '';

    if (songs.length > 0) {
      html += `<div class="search-category"><div class="search-category-title">Songs</div>`;
      songs.slice(0, 3).forEach(track => {
        html += `
          <div class="search-item-row" data-id="${track.id}">
            <img src="${track.artwork}" class="search-item-thumb">
            <div class="search-item-meta">
              <span class="search-item-title">${this.escapeHTML(track.title)}</span>
              <span class="search-item-sub">${this.escapeHTML(track.artist)}</span>
            </div>
          </div>
        `;
      });
      html += `</div>`;
    }

    if (artists.length > 0) {
      html += `<div class="search-category"><div class="search-category-title">Artists</div>`;
      artists.slice(0, 2).forEach(track => {
        html += `
          <div class="search-item-row" data-id="${track.id}">
            <img src="${track.artwork}" class="search-item-thumb">
            <div class="search-item-meta">
              <span class="search-item-title">${this.escapeHTML(track.artist)}</span>
              <span class="search-item-sub">Artist</span>
            </div>
          </div>
        `;
      });
      html += `</div>`;
    }

    panel.innerHTML = html;
    panel.hidden = false;

    panel.querySelectorAll('.search-item-row').forEach(row => {
      row.addEventListener('click', () => {
        const id = row.dataset.id;
        const realIndex = this.playlist.findIndex(t => t.id === id);
        if (realIndex !== -1) {
          this.loadTrack(realIndex, true);
          panel.hidden = true;
        }
      });
    });
  }

  applyTheme(themeName) {
    this.theme = themeName;
    let actualTheme = themeName;
    if (themeName === 'system') {
      actualTheme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    document.documentElement.dataset.theme = actualTheme;

    if (this.dom.themeBtnLight) this.dom.themeBtnLight.classList.toggle('active', themeName === 'light');
    if (this.dom.themeBtnDark) this.dom.themeBtnDark.classList.toggle('active', themeName === 'dark');
    if (this.dom.themeBtnSystem) this.dom.themeBtnSystem.classList.toggle('active', themeName === 'system');

    if (this.dom.themeIcon) {
      if (actualTheme === 'light') {
        this.dom.themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
      } else {
        this.dom.themeIcon.innerHTML = `<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>`;
      }
    }

    this.saveState();
  }

  setMobileTab(tab) {
    if (this.dom.mobileTabHome) this.dom.mobileTabHome.classList.toggle('active', tab === 'home');
    if (this.dom.mobileTabLibrary) this.dom.mobileTabLibrary.classList.toggle('active', tab === 'library');
    if (this.dom.mobileTabSearch) this.dom.mobileTabSearch.classList.toggle('active', tab === 'search');
  }

  initVisualizer() {
    if (this.isVisualizerInit || !this.visualizerCanvas) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;

      this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);

      this.isVisualizerInit = true;
      this.drawVisualizer();
    } catch (e) {
      console.warn('Web Audio Context visualizer notice:', e);
    }
  }

  drawVisualizer() {
    if (!this.analyser || !this.canvasCtx) return;

    requestAnimationFrame(() => this.drawVisualizer());

    const width = this.visualizerCanvas.width;
    const height = this.visualizerCanvas.height;
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    this.analyser.getByteFrequencyData(dataArray);

    this.canvasCtx.clearRect(0, 0, width, height);

    const barWidth = (width / bufferLength) * 1.5;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const barHeight = (dataArray[i] / 255) * height;

      const grad = this.canvasCtx.createLinearGradient(0, height, 0, 0);
      grad.addColorStop(0, 'rgba(250, 35, 59, 0.15)');
      grad.addColorStop(1, 'rgba(250, 35, 59, 0.85)');

      this.canvasCtx.fillStyle = grad;
      this.canvasCtx.fillRect(x, height - barHeight, barWidth - 2, barHeight);

      x += barWidth + 1;
    }
  }

  loadTrack(index, autoPlay = true) {
    if (index < 0 || index >= this.playlist.length) return;

    this.currentIndex = index;
    const track = this.playlist[this.currentIndex];

    this.audio.src = track.src;
    this.audio.load();

    this.dom.heroTitle.textContent = track.title;
    this.dom.heroArtist.textContent = track.artist;
    this.dom.heroAlbum.textContent = track.album || 'Single';
    this.dom.heroArtwork.src = track.artwork;
    if (this.dom.ambientBg) {
      this.dom.ambientBg.style.backgroundImage = `url(${track.artwork})`;
    }

    this.dom.dockArtwork.src = track.artwork;
    this.dom.dockTitle.textContent = track.title;
    this.dom.dockArtist.textContent = track.artist;

    this.dom.mobileArtwork.src = track.artwork;
    this.dom.mobileTitle.textContent = track.title;
    this.dom.mobileArtist.textContent = `${track.artist} • ${track.album || 'Single'}`;

    const isFav = this.favorites.has(track.id);
    this.dom.heroFavBtn.classList.toggle('active', isFav);
    this.dom.dockFavBtn.classList.toggle('active', isFav);
    this.dom.expandedFavBtn.classList.toggle('active', isFav);
    this.dom.mobileFavBtn.classList.toggle('active', isFav);

    if (!this.recentlyPlayed.includes(track.id)) {
      this.recentlyPlayed.unshift(track.id);
      if (this.recentlyPlayed.length > 20) this.recentlyPlayed.pop();
    }

    if (!this.dom.expandedPlayerView.hidden) {
      this.updateExpandedUI();
    }

    this.renderTrackList();
    this.saveState();

    if (autoPlay) {
      this.play();
    } else {
      this.pauseUI();
    }
  }

  play() {
    this.initVisualizer();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const playPromise = this.audio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        this.isPlaying = true;
        this.playUI();
      }).catch(err => {
        console.warn('Autoplay notice:', err);
        const track = this.playlist[this.currentIndex];
        if (track && track.fallbackSrc && this.audio.src !== track.fallbackSrc) {
          this.audio.src = track.fallbackSrc;
          this.audio.play().then(() => {
            this.isPlaying = true;
            this.playUI();
          }).catch(e => this.pauseUI());
        } else {
          this.pauseUI();
        }
      });
    }
  }

  pause() {
    this.audio.pause();
    this.isPlaying = false;
    this.pauseUI();
  }

  togglePlay() {
    if (this.playlist.length === 0) return;
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  playUI() {
    this.dom.heroPlayer.classList.add('playing');
    this.dom.heroPlayText.textContent = 'Pause';
    
    const pauseSVG = `<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>`;
    this.dom.heroPlayIcon.innerHTML = pauseSVG;
    this.dom.dockPlayIcon.innerHTML = pauseSVG;
    this.dom.expandedPlayIcon.innerHTML = pauseSVG;
    this.dom.mobilePlayIcon.innerHTML = pauseSVG;

    this.dom.btnPlayPause.classList.add('playing');
    this.dom.expandedBtnPlay.classList.add('playing');
    this.dom.mobileBtnPlay.classList.add('playing');

    this.renderTrackList();
  }

  pauseUI() {
    this.dom.heroPlayer.classList.remove('playing');
    this.dom.heroPlayText.textContent = 'Play';

    const playSVG = `<polygon points="5 3 19 12 5 21 5 3"></polygon>`;
    this.dom.heroPlayIcon.innerHTML = playSVG;
    this.dom.dockPlayIcon.innerHTML = playSVG;
    this.dom.expandedPlayIcon.innerHTML = playSVG;
    this.dom.mobilePlayIcon.innerHTML = playSVG;

    this.dom.btnPlayPause.classList.remove('playing');
    this.dom.expandedBtnPlay.classList.remove('playing');
    this.dom.mobileBtnPlay.classList.remove('playing');

    this.renderTrackList();
  }

  nextTrack() {
    if (this.playlist.length === 0) return;

    if (this.isShuffle && this.playlist.length > 1) {
      let randomIndex;
      do {
        randomIndex = Math.floor(Math.random() * this.playlist.length);
      } while (randomIndex === this.currentIndex);
      this.loadTrack(randomIndex, true);
    } else {
      const nextIndex = (this.currentIndex + 1) % this.playlist.length;
      this.loadTrack(nextIndex, true);
    }
  }

  prevTrack() {
    if (this.playlist.length === 0) return;
    if (this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      return;
    }

    const prevIndex = (this.currentIndex - 1 + this.playlist.length) % this.playlist.length;
    this.loadTrack(prevIndex, true);
  }

  onTrackEnded() {
    if (this.repeatMode === 1) {
      this.audio.currentTime = 0;
      this.play();
    } else if (this.repeatMode === 2 || this.currentIndex < this.playlist.length - 1 || this.isShuffle) {
      this.nextTrack();
    } else {
      this.pause();
      this.audio.currentTime = 0;
    }
  }

  onTimeUpdate() {
    if (!this.audio.duration) return;
    this.updateSeekUI();
  }

  onLoadedMetadata() {
    const durationStr = this.formatTime(this.audio.duration);
    this.dom.totalDuration.textContent = durationStr;
    this.dom.expandedTotalDuration.textContent = durationStr;
    this.dom.mobileTotalDuration.textContent = durationStr;
  }

  onAudioError(e) {
    console.warn('Audio element error:', e);
    const track = this.playlist[this.currentIndex];
    
    if (track && track.fallbackSrc && this.audio.src !== track.fallbackSrc) {
      this.showToast(`Stream issue. Switched to fallback synth audio.`);
      this.audio.src = track.fallbackSrc;
      if (this.isPlaying) this.audio.play();
    } else {
      this.showToast(`Unable to play "${track ? track.title : 'Track'}". Skipping...`);
      setTimeout(() => this.nextTrack(), 1000);
    }
  }

  updateSeekUI() {
    const current = this.audio.currentTime || 0;
    const duration = this.audio.duration || 1;
    const percentage = (current / duration) * 100;

    this.dom.seekSlider.value = percentage;
    this.dom.expandedSeekSlider.value = percentage;
    this.dom.mobileSeekSlider.value = percentage;
    
    this.dom.seekFill.style.width = `${percentage}%`;
    this.dom.expandedSeekFill.style.width = `${percentage}%`;
    this.dom.mobileSeekFill.style.width = `${percentage}%`;

    const formattedTime = this.formatTime(current);
    this.dom.currentTime.textContent = formattedTime;
    this.dom.expandedCurrentTime.textContent = formattedTime;
    this.dom.mobileCurrentTime.textContent = formattedTime;
  }

  seekRelative(seconds) {
    if (!this.audio.duration) return;
    this.audio.currentTime = Math.max(0, Math.min(this.audio.duration, this.audio.currentTime + seconds));
    this.updateSeekUI();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this.audio.volume = this.volume;
    this.isMuted = this.volume === 0;
    this.updateVolumeUI();
    this.saveState();
  }

  toggleMute() {
    if (this.isMuted) {
      this.isMuted = false;
      this.setVolume(this.previousVolume > 0 ? this.previousVolume : 0.8);
      this.showToast('Unmuted');
    } else {
      this.previousVolume = this.volume;
      this.isMuted = true;
      this.audio.volume = 0;
      this.updateVolumeUI();
      this.showToast('Muted');
    }
  }

  updateVolumeUI() {
    const displayVol = this.isMuted ? 0 : this.volume;
    this.dom.volumeSlider.value = displayVol;
    this.dom.volumeFill.style.width = `${displayVol * 100}%`;

    let svgPath = '';
    if (displayVol === 0 || this.isMuted) {
      svgPath = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`;
    } else if (displayVol < 0.5) {
      svgPath = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>`;
    } else {
      svgPath = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>`;
    }
    this.dom.volumeIcon.innerHTML = svgPath;
  }

  toggleShuffle() {
    this.isShuffle = !this.isShuffle;
    this.updateControlsUI();
    this.saveState();
    this.showToast(`Shuffle: ${this.isShuffle ? 'On' : 'Off'}`);
  }

  toggleRepeat() {
    this.repeatMode = (this.repeatMode + 1) % 3;
    this.updateControlsUI();
    this.saveState();
    const modes = ['Off', 'One', 'All'];
    this.showToast(`Repeat Mode: ${modes[this.repeatMode]}`);
  }

  updateControlsUI() {
    this.dom.btnShuffle.classList.toggle('active', this.isShuffle);
    this.dom.expandedBtnShuffle.classList.toggle('active', this.isShuffle);
    this.dom.mobileBtnShuffle.classList.toggle('active', this.isShuffle);

    const isRepeatOn = this.repeatMode > 0;
    this.dom.btnRepeat.classList.toggle('active', isRepeatOn);
    this.dom.expandedBtnRepeat.classList.toggle('active', isRepeatOn);
    this.dom.mobileBtnRepeat.classList.toggle('active', isRepeatOn);

    this.dom.btnRepeat.classList.toggle('repeat-one', this.repeatMode === 1);
    this.dom.expandedBtnRepeat.classList.toggle('repeat-one', this.repeatMode === 1);
    this.dom.mobileBtnRepeat.classList.toggle('repeat-one', this.repeatMode === 1);
  }

  toggleFavoriteCurrent() {
    const currentTrack = this.playlist[this.currentIndex];
    if (!currentTrack) return;
    this.toggleFavorite(currentTrack.id);
  }

  toggleFavorite(trackId) {
    if (this.favorites.has(trackId)) {
      this.favorites.delete(trackId);
      this.showToast('Removed from Favorites');
    } else {
      this.favorites.add(trackId);
      this.showToast('Added to Favorites');
    }

    const currentTrack = this.playlist[this.currentIndex];
    if (currentTrack && currentTrack.id === trackId) {
      const isFav = this.favorites.has(trackId);
      this.dom.heroFavBtn.classList.toggle('active', isFav);
      this.dom.dockFavBtn.classList.toggle('active', isFav);
      this.dom.expandedFavBtn.classList.toggle('active', isFav);
      this.dom.mobileFavBtn.classList.toggle('active', isFav);
    }

    this.updateTrackCount();
    this.renderTrackList();
    this.saveState();
  }

  handleFileUpload(files) {
    if (!files || files.length === 0) return;

    let addedCount = 0;
    Array.from(files).forEach((file, idx) => {
      if (!file.type.startsWith('audio/')) return;

      const objectUrl = URL.createObjectURL(file);
      
      let title = file.name.replace(/\.[^/.]+$/, "");
      let artist = 'Local Artist';
      let album = 'Uploaded Music';

      if (title.includes('-')) {
        const parts = title.split('-');
        artist = parts[0].trim();
        title = parts.slice(1).join('-').trim();
      }

      const newTrack = {
        id: `upload-${Date.now()}-${idx}`,
        title: title || 'Local Track',
        artist: artist,
        album: album,
        duration: 0,
        src: objectUrl,
        isLocal: true,
        artwork: createProceduralArtwork(title, artist, '#fa233b', '#8e8e93')
      };

      this.playlist.push(newTrack);
      addedCount++;
    });

    if (addedCount > 0) {
      this.showToast(`Added ${addedCount} song${addedCount > 1 ? 's' : ''}`);
      this.updateTrackCount();
      this.renderTrackList();
      
      if (this.playlist.length === addedCount) {
        this.loadTrack(0, true);
      }
      this.saveState();
    }
  }

  deleteTrack(trackId, e) {
    if (e) e.stopPropagation();

    const deleteIndex = this.playlist.findIndex(t => t.id === trackId);
    if (deleteIndex === -1) return;

    this.playlist.splice(deleteIndex, 1);
    this.favorites.delete(trackId);

    if (this.playlist.length === 0) {
      this.pause();
      this.currentIndex = 0;
    } else if (deleteIndex === this.currentIndex) {
      this.loadTrack(Math.min(deleteIndex, this.playlist.length - 1), this.isPlaying);
    } else if (deleteIndex < this.currentIndex) {
      this.currentIndex--;
    }

    this.updateTrackCount();
    this.renderTrackList();
    this.saveState();
    this.showToast('Track removed');
  }

  getFilteredPlaylist() {
    return this.playlist.filter(track => {
      if (this.currentFilter === 'favorites' && !this.favorites.has(track.id)) return false;
      if (this.currentFilter === 'uploaded' && !track.isLocal) return false;
      if (this.currentFilter === 'recent' && !this.recentlyPlayed.includes(track.id)) return false;

      if (this.searchQuery) {
        const query = this.searchQuery;
        const matchTitle = track.title.toLowerCase().includes(query);
        const matchArtist = track.artist.toLowerCase().includes(query);
        const matchAlbum = (track.album || '').toLowerCase().includes(query);
        return matchTitle || matchArtist || matchAlbum;
      }

      return true;
    });
  }

  renderTrackList() {
    const filtered = this.getFilteredPlaylist();

    const headings = {
      all: 'Listen Now',
      recent: 'Recently Played',
      favorites: 'Favorites',
      playlist: 'All Songs',
      uploaded: 'Uploaded Songs'
    };
    this.dom.queueHeading.textContent = headings[this.currentFilter] || 'Up Next';
    this.dom.queueCount.textContent = `${filtered.length} song${filtered.length === 1 ? '' : 's'} • Drag rows to reorder`;

    if (filtered.length === 0) {
      this.dom.trackList.innerHTML = '';
      this.dom.emptyState.hidden = false;
      return;
    }
    this.dom.emptyState.hidden = true;

    this.dom.trackList.innerHTML = filtered.map((track, idx) => {
      const isCurrent = this.playlist[this.currentIndex] && this.playlist[this.currentIndex].id === track.id;
      const isFav = this.favorites.has(track.id);

      return `
        <div class="track-row ${isCurrent ? 'active' : ''}" data-id="${track.id}" draggable="true">
          <div class="col-num">
            ${isCurrent && this.isPlaying ? `
              <div class="row-eq"><span></span><span></span><span></span></div>
            ` : `
              <span class="row-num-text">${idx + 1}</span>
              <svg viewBox="0 0 24 24" class="row-play-icon" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            `}
          </div>

          <div class="col-title">
            <img src="${track.artwork}" alt="${track.title}" class="row-thumb">
            <div class="row-meta">
              <span class="row-title">${this.escapeHTML(track.title)}</span>
              <span class="row-artist">${this.escapeHTML(track.artist)}</span>
            </div>
          </div>

          <div class="col-album desktop-only">${this.escapeHTML(track.album || 'Single')}</div>

          <div class="col-duration">${this.formatTime(track.duration || 180)}</div>

          <div class="col-actions">
            <button class="btn-icon btn-sm btn-row-fav ${isFav ? 'active' : ''}" data-action="fav" data-id="${track.id}" aria-label="Favorite" data-tooltip="Favorite">
              <svg viewBox="0 0 24 24" class="icon-sm" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
            ${track.isLocal ? `
              <button class="btn-icon btn-sm btn-row-delete" data-action="delete" data-id="${track.id}" aria-label="Delete" data-tooltip="Remove">
                <svg viewBox="0 0 24 24" class="icon-sm" fill="none" stroke="currentColor" stroke-width="1.8">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    this.bindQueueDragAndDrop();

    this.dom.trackList.querySelectorAll('.track-row').forEach(row => {
      row.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('[data-action]');
        const id = row.dataset.id;
        
        if (actionBtn) {
          e.stopPropagation();
          const action = actionBtn.dataset.action;
          if (action === 'fav') this.toggleFavorite(id);
          if (action === 'delete') this.deleteTrack(id, e);
          return;
        }

        const realIndex = this.playlist.findIndex(t => t.id === id);
        if (realIndex !== -1) {
          if (realIndex === this.currentIndex) {
            this.togglePlay();
          } else {
            this.loadTrack(realIndex, true);
          }
        }
      });
    });
  }

  bindQueueDragAndDrop() {
    const rows = this.dom.trackList.querySelectorAll('.track-row');
    rows.forEach(row => {
      row.addEventListener('dragstart', (e) => {
        this.draggedTrackId = row.dataset.id;
        row.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });

      row.addEventListener('dragend', () => {
        row.classList.remove('dragging');
        rows.forEach(r => r.classList.remove('drop-target-above', 'drop-target-below'));
      });

      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (row.dataset.id === this.draggedTrackId) return;

        const rect = row.getBoundingClientRect();
        const middle = rect.top + rect.height / 2;
        rows.forEach(r => r.classList.remove('drop-target-above', 'drop-target-below'));

        if (e.clientY < middle) {
          row.classList.add('drop-target-above');
        } else {
          row.classList.add('drop-target-below');
        }
      });

      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const targetId = row.dataset.id;
        rows.forEach(r => r.classList.remove('drop-target-above', 'drop-target-below'));

        if (!this.draggedTrackId || this.draggedTrackId === targetId) return;

        const draggedIndex = this.playlist.findIndex(t => t.id === this.draggedTrackId);
        const targetIndex = this.playlist.findIndex(t => t.id === targetId);

        if (draggedIndex !== -1 && targetIndex !== -1) {
          const [movedTrack] = this.playlist.splice(draggedIndex, 1);
          this.playlist.splice(targetIndex, 0, movedTrack);
          
          if (this.currentIndex === draggedIndex) {
            this.currentIndex = targetIndex;
          } else if (draggedIndex < this.currentIndex && targetIndex >= this.currentIndex) {
            this.currentIndex--;
          } else if (draggedIndex > this.currentIndex && targetIndex <= this.currentIndex) {
            this.currentIndex++;
          }

          this.renderTrackList();
          this.saveState();
          this.showToast('Queue reordered');
        }
      });
    });
  }

  updateTrackCount() {
    const uploadedCount = this.playlist.filter(t => t.isLocal).length;
    this.dom.badgeFavorites.textContent = this.favorites.size;
    this.dom.badgeTotal.textContent = this.playlist.length;
    this.dom.badgeUploaded.textContent = uploadedCount;
  }

  openSidebar() {
    this.dom.sidebar.classList.add('open');
    this.dom.sidebarBackdrop.classList.add('open');
  }

  closeSidebar() {
    this.dom.sidebar.classList.remove('open');
    this.dom.sidebarBackdrop.classList.remove('open');
  }

  showToast(msg) {
    if (!this.dom.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <svg viewBox="0 0 24 24" class="icon-sm" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>${this.escapeHTML(msg)}</span>
    `;
    this.dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      setTimeout(() => toast.remove(), 250);
    }, 2400);
  }

  formatTime(secs) {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  escapeHTML(str) {
    return (str || '').replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  saveState() {
    try {
      const state = {
        volume: this.volume,
        isMuted: this.isMuted,
        isShuffle: this.isShuffle,
        repeatMode: this.repeatMode,
        favorites: Array.from(this.favorites),
        recentlyPlayed: this.recentlyPlayed,
        currentIndex: this.currentIndex,
        theme: this.theme
      };
      localStorage.setItem('pulse_player_apple_state_v2', JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage save state notice:', e);
    }
  }

  loadState() {
    try {
      const data = localStorage.getItem('pulse_player_apple_state_v2');
      if (data) {
        const state = JSON.parse(data);
        if (typeof state.volume === 'number') this.volume = state.volume;
        if (typeof state.isMuted === 'boolean') this.isMuted = state.isMuted;
        if (typeof state.isShuffle === 'boolean') this.isShuffle = state.isShuffle;
        if (typeof state.repeatMode === 'number') this.repeatMode = state.repeatMode;
        if (Array.isArray(state.favorites)) this.favorites = new Set(state.favorites);
        if (Array.isArray(state.recentlyPlayed)) this.recentlyPlayed = state.recentlyPlayed;
        if (typeof state.currentIndex === 'number' && state.currentIndex < this.playlist.length) {
          this.currentIndex = state.currentIndex;
        }
        if (state.theme) this.theme = state.theme;
      }
    } catch (e) {
      console.warn('LocalStorage load state notice:', e);
    }
  }
}

// Instantiate Pulse 2.0 Engine
document.addEventListener('DOMContentLoaded', () => {
  window.pulsePlayer = new PulsePlayer();
});
