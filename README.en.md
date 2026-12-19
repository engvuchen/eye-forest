# EyeForest (林息)

[简体中文](./README.md) | **English**

A Windows desktop eye-care break reminder client built with Electron (zero-build, runs directly).

## Key Features
- **Default Work/Break Rhythm**: Works for **25 minutes** and rests for **5 minutes** by default. Work duration (1–120 min), break duration (1–60 min), and launch-at-login can be customized in Settings.
- **5-Second Gradual Fullscreen Eye-Care Overlay**: When work time ends, a low-blue-light deep-forest gradient screensaver smoothly fades in across all connected displays over ~5 seconds. Click **Skip** at any time to dismiss the break and restart the work timer (skipped breaks do not count toward achievements).
- **Smart Screen-Off Detection (Windows)**: Combines Electron `powerMonitor` with native Windows `RegisterPowerSettingNotification` (`GUID_CONSOLE_DISPLAY_STATE`):
  - Turning off the display during work pauses the 25-minute countdown and automatically resumes on wake (manual pause stays paused).
  - Turning off the display during a break does **not** pause the 5-minute countdown; if the break finishes while the screen is off, the celebration triggers immediately upon wake.
- **Fireworks Celebration**: Completing a 5-minute break transitions into an HTML5 Canvas fireworks & confetti celebration, auto-dismissing after 8 seconds or immediately when clicking **Continue**.
- **System Tray Controls**: Right-click the tray icon to toggle **Pause / Resume**, view remaining time, open Forest Achievements, start a break immediately, open Settings, or Quit.
- **Forest Achievement System (Permanent Cumulative Progress)**: Every completed break permanently accumulates toward growing a single broadleaf tree into an ancient forest across 6 illustrated stages (alongside daily count and streak tracking):
  1. `0` breaks — **Quiet Seed** (`assets/forest/stage-1.jpg`)
  2. `1` break — **Sprouting Sapling** (`assets/forest/stage-2.jpg`)
  3. `5` breaks — **Young Verdant Grove** (`assets/forest/stage-3.jpg`)
  4. `15` breaks — **Flourishing Canopy** (`assets/forest/stage-4.jpg`)
  5. `35` breaks — **Misty Great Tree** (`assets/forest/stage-5.jpg`)
  6. `70` breaks — **Emerald Sanctuary Forest** (`assets/forest/stage-6.jpg`)

## Run & Test
```powershell
npm install # Install dependencies (including Electron)
npm start   # Launch the desktop client
npm test    # Run unit tests for timer engine and achievements
```
