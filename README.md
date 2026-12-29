<div align="center">

# 🌸 Season Bloom

**An interactive 3D WebGL2 cherry blossom tree sculpted entirely out of glowing typographic characters—living through all four seasons in real time.**

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-FF6347?style=for-the-badge&logo=googlechrome&logoColor=white)](https://nsxstudio.github.io/season-bloom/)
[![Code View](https://img.shields.io/badge/CODE_VIEW-0F172A?style=for-the-badge&logo=javascript&logoColor=FF6347)](https://nsxstudio.github.io/season-bloom/?code=1)
[![MIT License](https://img.shields.io/badge/LICENSE-MIT-22C55E?style=for-the-badge)](./LICENSE)

![WebGL2](https://img.shields.io/badge/WebGL2-GLSL_ES_3.00-990000?style=flat-square&logo=webgl&logoColor=white)
![WebCodecs](https://img.shields.io/badge/Export-1080p_MP4_WebCodecs-3B82F6?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-10B981?style=flat-square)
![Studio](https://img.shields.io/badge/NSX_Studio-2026-FF6347?style=flat-square)

</div>

---

## ✨ Highlights

* 🌸 **4-Season Living Cycle:** Smoothly transitions through **Spring** (blossoms & falling petal carpet), **Summer** (lush green canopy & ripening cherries), **Autumn** (fiery foliage & leaf storm), **Winter** (snow-coated branches & 6-armed snowflakes), and back into full spring bloom.
* 💌 **Live Name Personalization:** Type any name in the frosted-glass dock to dynamically rewrite every petal, branch, grass blade, and aurora ribbon in real time (`I love you [Name]`) without resetting the camera or timeline.
* 🔗 **Shareable Recipient Links:** One-tap **Share** generates a personalized URL (`?to=Name&season=all&code=0`) that opens directly in a clean, distraction-free recipient view.
* 🎬 **1080×1920 (9:16) HD MP4 Export:** Built-in hardware-accelerated WebCodecs (`H.264`) video exporter renders a crisp 15-second vertical Reel directly in the browser—supporting both full-screen and split-screen **Code View**.
* 🎮 **Interactive 3D Stage:** Drag to orbit, pinch/scroll to zoom, scrub to any second of the year, lock a specific season, or toggle live scrolling syntax-highlighted source code.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **3D Engine** | Raw **WebGL2 / GLSL ES 3.00** (instanced quad rendering, procedural font atlas) |
| **Post-Processing** | Multi-pass Gaussian bloom, filmic tone mapping, domain-warped aurora shaders |
| **Video Exporter** | Browser **WebCodecs API** (`VideoEncoder`) + custom pure-JS MP4 muxer |
| **Architecture** | 100% standalone Vanilla HTML5, CSS3 & JavaScript (zero external libraries) |

---

## 🚀 Quick Launch

<div align="center">

[![Open Full Experience](https://img.shields.io/badge/▶_OPEN_FULL_EXPERIENCE-FF6347?style=for-the-badge)]([https://nsxstudio.github.io/season-bloom/](https://nsxstudio.github.io/season-bloom/))
&nbsp;
[![Open Split Code View](https://img.shields.io/badge/</>__OPEN_CODE_VIEW-1E293B?style=for-the-badge)](https://nsxstudio.github.io/season-bloom/?code=1)

</div>

### Run Locally

1. Clone the repository:
```bash
git clone https://github.com/nsxstudio/season-bloom.git
cd season-bloom
```
2. Serve over `localhost` or `https` (required for `VideoEncoder` 1080p MP4 export):
```bash
npx serve .
```

---

<div align="center">

Built by **Nischay Soni** • **NSX Studio**

</div>
