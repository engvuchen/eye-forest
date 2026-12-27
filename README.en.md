# EyeForest (林息)

[简体中文](./README.md) | **English**

A Windows desktop eye-care break reminder client built with Electron (zero-build, runs directly).

## Key Features
- **Default work and break schedule** — Take a **20-second** break every **25 minutes**. After three completed short breaks, the fourth break lasts **5 minutes**. Settings let you adjust work time (1–120 minutes), short breaks (1–300 seconds), long breaks (1–60 minutes) and launch at login. Disabling long breaks resets the cycle.
- **5-Second Gradual Fullscreen Eye-Care Overlay**: When work time ends, a full-screen illustration with a countdown and a break prompt on the primary display smoothly fades in across all connected displays over ~5 seconds. Click **Skip** at any time to dismiss the break and restart the work timer (skipped breaks do not count toward achievements).
- **Smart Screen-Off Detection (Windows)**: Combines Electron `powerMonitor` with native Windows `RegisterPowerSettingNotification` (`GUID_CONSOLE_DISPLAY_STATE`):
  - Turning off the display during work pauses the 25-minute countdown and automatically resumes on wake (manual pause stays paused).
  - Breaks continue while the display is off. If a break ends during that time, the celebration starts on wake.
- **Fireworks Celebration** — Completing either break starts a Canvas fireworks and confetti celebration. It ends after 8 seconds or when you click **Continue**.
- **System Tray Controls**: Right-click the tray icon to toggle **Pause / Resume**, view remaining time, open the weekly gallery, start a break immediately, open Settings, or Quit.
- **Weekly gallery** — Seven illustrations unlock at 0, 1, 8, 18, 30, 45 and 60 completed breaks each local Monday–Sunday. Each completed break counts once. Skipping a break leaves the cycle unchanged. Lifetime totals and streaks carry over. The dashboard, screensaver and tray icon use colors sampled from the current illustration.
- **Weekly content** — A device-local Codex automation generates seven illustrations and Chinese prompts on Mondays at 08:00. It needs Codex access and available usage. Set it up separately on other devices. Publish the complete set under `assets/weekly/YYYY-MM-DD/` using Monday's date, with `issue.json` and `1.jpg` through `7.jpg` following the first issue. The app checks every 30 seconds and uses the most recent published issue until the next one arrives.

## Run & Test
```powershell
npm install # Install dependencies (including Electron)
npm start   # Launch the desktop client
npm test    # Run unit tests for timer engine and achievements
```
