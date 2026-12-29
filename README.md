# Season Bloom

An interactive, zero-dependency 3D WebGL2 experience where an entire cherry blossom tree—bark, petals, summer leaves, ripening cherries, autumn foliage, snow, meadow grass, and aurora sky—is sculpted from glowing typographic characters.

**Live Demo:** [https://nischaykrsoni.github.io/season-bloom/](https://nischaykrsoni.github.io/season-bloom/)

## Features

- **4-Season Living Cycle:** Smoothly transitions through **Spring** (blossoms & falling petal carpet), **Summer** (lush green canopy & ripening cherries), **Autumn** (fiery foliage & leaf storm), **Winter** (snow-coated branches & 6-armed snowflakes), and back into full spring bloom.
- **Live Name Personalization:** Type any name in the frosted-glass dock to dynamically rewrite every petal, branch, grass blade, and aurora ribbon in real time (`I love you [Name]`) without resetting the camera or timeline.
- **Shareable Recipient Links:** One-tap **Share** generates a personalized URL (`?to=Name&season=all&code=0`) that opens directly in a clean, distraction-free recipient view.
- **1080x1920 (9:16) HD MP4 Export:** Built-in hardware-accelerated WebCodecs (`H.264`) video exporter renders a crisp 15-second vertical Reel directly in the browser—supporting both full-screen and split-screen **Code View**.
- **Interactive Camera & Timeline:** Drag to orbit, pinch/scroll to zoom, scrub to any second of the year, lock a specific season, or toggle live scrolling syntax-highlighted source code.

## Tech Stack

- **Rendering:** Vanilla HTML5, CSS3, and raw **WebGL2 / GLSL ES 3.00** (instanced quad rendering, procedural font atlas, multi-pass Gaussian bloom, and domain-warped typographic aurora shaders)
- **Video Export:** Browser **WebCodecs API** (`VideoEncoder`) + custom pure-JavaScript MP4 muxer
- **Dependencies:** None (100% standalone vanilla code)

## Local Setup

1. Clone the repository:
```bash
git clone https://github.com/nischaykrsoni/season-bloom.git
cd season-bloom
```
2. Serve the folder over `localhost` or `https` (required for `VideoEncoder` MP4 export):
```bash
npx serve .
```

## Author

Built by **Nischay Soni** (NSX Studio)
