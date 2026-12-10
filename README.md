# ACX Batcher + 2s Spot Audit

A browser console script for [ACX](https://www.acx.com/dashboard) audio upload pages that helps batch-assign audio files to upload slots and run a pauseable 2-second spot audit across track play buttons.

## How to Use It

1. Open your audiobook project's audio upload page on **ACX**.
2. Open the browser **Console**:
   - **Mac (Chrome):** Press `Cmd + Option + J`
   - **Windows/Linux (Chrome):** Press `Ctrl + Shift + J`
3. Copy the contents of `acx-batcher-spot-audit.js`, paste it into the Console, and press **Enter**.
4. The **ACX Batcher + 2s Audit** panel will appear in the top-right corner of the page. Refreshing the page removes the panel.

## Controls

- **Dry run preview in Console:** Logs the planned file-to-slot mapping in the Console without attaching files yet. Uncheck it when you are ready to assign files.
- **Start #:** Choose which slot or play button index to start from.
- **Upload delay (ms):** Wait time between assigning files (default `5000` ms).
- **Listen (ms):** How long each track plays during the spot audit (default `2200` ms).
- **Play 2s Each:** Steps through visible play buttons, plays each track briefly, and clicks the active button again to return the icon to Play before moving on.
- **Next / Pause / Stop / `_`:** Skip to the next track immediately, pause/resume and stop active playback, halt the run, or collapse the panel.

## Notes & Safety

- This is an unofficial helper script, not an ACX feature.
- Wait for all uploads and processing to finish, verify track order and running time, and review ACX's [audio submission requirements](https://help.acx.com/s/article/what-are-the-acx-audio-submission-requirements) before submitting for review.

## Support

If this saved you some time or wrist strain, you can buy me a coffee here: [buymeacoffee.com/daveperry](https://buymeacoffee.com/daveperry)
