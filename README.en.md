# EyeForest (林息)

[简体中文](./README.md) | **English**

A Windows desktop eye-care break reminder client built with Electron (zero-build, runs directly).

## Key Features
- **Default Work/Break Rhythm**: Works for **25 minutes** and rests for **5 minutes** by default. Work duration (1–120 min), break duration (1–60 min), and launch-at-login can be customized in Settings.
- **5-Second Gradual Fullscreen Eye-Care Overlay**: When work time ends, a full-screen illustration with a countdown and a break prompt on the primary display smoothly fades in across all connected displays over ~5 seconds. Click **Skip** at any time to dismiss the break and restart the work timer (skipped breaks do not count toward achievements).
- **Smart Screen-Off Detection (Windows)**: Combines Electron `powerMonitor` with native Windows `RegisterPowerSettingNotification` (`GUID_CONSOLE_DISPLAY_STATE`):
  - Turning off the display during work pauses the 25-minute countdown and automatically resumes on wake (manual pause stays paused).
  - Turning off the display during a break does **not** pause the 5-minute countdown; if the break finishes while the screen is off, the celebration triggers immediately upon wake.
- **Fireworks Celebration**: Completing a 5-minute break transitions into an HTML5 Canvas fireworks & confetti celebration, auto-dismissing after 8 seconds or immediately when clicking **Continue**.
- **System Tray Controls**: Right-click the tray icon to toggle **Pause / Resume**, view remaining time, open the weekly gallery, start a break immediately, open Settings, or Quit.
- **Weekly gallery** — Seven illustrations unlock at 0, 1, 10, 24, 42, 65 and 90 completed breaks each local Monday–Sunday. Lifetime totals and streaks carry over. The dashboard, screensaver and tray icon use colors sampled from the current illustration.
- **Weekly content** — A device-local Codex automation generates seven illustrations and Chinese prompts on Mondays at 08:00. It needs Codex access and available usage. Set it up separately on other devices. Publish the complete set under `assets/weekly/YYYY-MM-DD/` using Monday's date, with `issue.json` and `1.jpg` through `7.jpg` following the first issue. The app checks every 30 seconds and uses the most recent published issue until the next one arrives.

## Run & Test
```powershell
npm install # Install dependencies (including Electron)
npm start   # Launch the desktop client
npm test    # Run unit tests for timer engine and achievements
```
