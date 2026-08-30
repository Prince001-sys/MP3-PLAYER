# 🎵 Pulse Music Player v2.0

> A premium macOS-inspired web music player built with pure HTML5, CSS3 & Vanilla JavaScript.

![Pulse Music Player](https://img.shields.io/badge/Version-2.0-fa233b?style=for-the-badge)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

---

## 🌐 Live Demo

**👉 [Open Pulse Music Player](https://prince001-sys.github.io/MUSIC-PLAYER/)**

---

## ✨ Features

### 🎧 Playback
- HTML5 Audio API playback (Play, Pause, Next, Prev)
- Seek scrubber with real-time progress
- Volume control + Mute toggle
- Shuffle mode & 3-state Repeat (Off / One / All)
- Web Audio API spectrum visualizer

### 🖥️ macOS-Inspired UI
- Glassmorphism sidebar with navigation
- Cinematic ambient artwork background blur
- Floating dock player bar
- Expandable full-screen player overlay
- Light Mode & Dark Mode themes

### 🖱️ Advanced Interactions
- **Right-click context menu** on tracks (Play Next, Favorite, Copy Title, Remove)
- **Native tooltips** on all icon buttons (250ms delay)
- **Drag & Drop queue reordering** — drag tracks to rearrange
- **Categorized search** — results grouped into Songs, Artists, Albums
- **Heart burst animation** on favorite

### 📂 Library Management
- Upload local MP3 / audio files
- Drag & Drop audio files from desktop
- Favorites playlist
- Recently played tracking
- LocalStorage state persistence (volume, theme, favorites saved)

### ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / Pause |
| `←` `→` | Seek ±5 seconds |
| `↑` `↓` | Volume ±5% |
| `M` | Toggle Mute |
| `F` | Favorite current track |
| `S` | Toggle Shuffle |
| `R` | Cycle Repeat mode |
| `Esc` | Close overlays |

---

## 🚀 Getting Started

### Option 1 — Open directly
Just open `index.html` in any modern browser. No server needed.

### Option 2 — Local server
```bash
# Using Node.js http-server
npx http-server . -p 8080

# Then open
http://localhost:8080
```

---

## 🗂️ Project Structure

```
MUSIC-PLAYER/
├── index.html      # App layout & HTML structure
├── style.css       # macOS-inspired design system
├── app.js          # Player engine & all logic
└── README.md       # This file
```

---

## 🎨 Design System

| Token | Dark Mode | Light Mode |
|-------|-----------|------------|
| Background | `#161618` | `#f5f5f7` |
| Surface | Glass `rgba(38,38,42,0.65)` | Glass `rgba(255,255,255,0.75)` |
| Accent | `#fa233b` (Crimson Red) | `#fa233b` |
| Text Primary | `#f2f2f7` | `#1c1c1e` |
| Font | SF Pro Display / Inter / System UI | — |

---

## 📱 Responsive

| Breakpoint | Layout |
|-----------|--------|
| Desktop (>1024px) | Sidebar + Main Content + Floating Dock |
| Tablet (768–1024px) | Compact sidebar + adjusted grid |
| Mobile (<768px) | Bottom nav bar + Mobile player overlay sheet |

---

## 🛠️ Tech Stack

- **HTML5** — Semantic structure, Audio API, Canvas API
- **CSS3** — Custom properties, Grid, Glassmorphism, Animations
- **Vanilla JavaScript** — No frameworks, no dependencies
- **Web Audio API** — Real-time spectrum visualizer
- **Canvas API** — Procedural album artwork generator

---

## 📄 License

MIT License — free to use and modify.

---

<div align="center">
  Made with ❤️ · Pulse Music Player v2.0
</div>
