(() => {
  document.getElementById('acx-batch-helper')?.remove();

  let paused = false;
  let stopRequested = false;
  let skipCurrentWait = false;
  let activePlayBtn = null;

  const sleep = (ms) =>
    new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (stopRequested || skipCurrentWait || Date.now() - start >= ms) {
          skipCurrentWait = false;
          resolve();
        } else {
          setTimeout(tick, 100);
        }
      };
      setTimeout(tick, Math.min(100, ms));
    });

  const waitWhilePaused = async (logEl) => {
    while (paused && !stopRequested) {
      logEl.textContent = 'Paused — click Resume to continue.';
      await sleep(250);
    }
  };

  const stopActiveRow = () => {
    document.querySelectorAll('audio').forEach((audioEl) => {
      try {
        if (!audioEl.paused) audioEl.pause();
        audioEl.currentTime = 0;
      } catch (_) {}
    });

    if (activePlayBtn && activePlayBtn.isConnected) {
      try {
        activePlayBtn.click();
      } catch (_) {}
    }
    activePlayBtn = null;
  };

  const isUploadTrigger = (el) => {
    if (!el) return true;
    if (el.tagName === 'INPUT' && el.type === 'file') return true;
    if (el.closest('label')?.querySelector('input[type="file"]')) return true;
    const text = `${el.getAttribute('aria-label') || ''} ${el.title || ''} ${el.textContent || ''}`.toLowerCase();
    return /\b(upload|file|choose|browse|replace|re-upload|delete|remove|more)\b/.test(text);
  };

  const findPlayButtonsOnPage = () => {
    const allControls = Array.from(document.querySelectorAll('button, [role="button"]')).filter(
      (btn) =>
        !btn.closest('#acx-batch-helper') &&
        btn.offsetParent !== null &&
        !btn.disabled &&
        !isUploadTrigger(btn)
    );

    const explicitPlay = allControls.filter((btn) => {
      const aria = (btn.getAttribute('aria-label') || '').toLowerCase();
      const title = (btn.title || '').toLowerCase();
      const testId = (btn.getAttribute('data-testid') || '').toLowerCase();
      const cls = (btn.className || '').toString().toLowerCase();
      return /\bplay\b/.test(`${aria} ${title} ${testId} ${cls}`) && !/\b(pause|stop)\b/.test(`${aria} ${title}`);
    });

    if (explicitPlay.length > 0) return explicitPlay;

    return allControls.filter((btn) => {
      const rect = btn.getBoundingClientRect();
      if (rect.width === 0 || rect.width > 55 || rect.height > 55) return false;
      const row =
        btn.closest('tr, li, [class*="row"], [class*="track"], [class*="chapter"], [class*="section"]') ||
        btn.parentElement?.parentElement;
      const rowText = row?.innerText || '';
      return /\b\d{1,2}:\d{2}\b/.test(rowText);
    });
  };

  const getRowLabel = (btn, index, total) => {
    let node = btn.parentElement;
    for (let depth = 0; depth < 8 && node; depth++) {
      const inputVal = Array.from(node.querySelectorAll('input[type="text"]'))
        .map((i) => i.value?.trim())
        .find((v) =>
          /^(Opening credits|Closing credits|Retail sample|Prologue|Epilogue|Chapter\s+\d+|Part\s+\d+)/i.test(v)
        );
      if (inputVal) return inputVal;

      const lines = (node.innerText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const match = lines.find((line) =>
        /^(Opening credits|Closing credits|Retail sample|Prologue|Epilogue|Chapter\s+\d+|Part\s+\d+)/i.test(line)
      );
      if (match) return match;
      node = node.parentElement;
    }
    return `Track ${index + 1} of ${total}`;
  };

  const allInputs = Array.from(document.querySelectorAll('input[type="file"]'));
  const initialPlayButtons = findPlayButtonsOnPage();

  const bar = document.createElement('div');
  bar.id = 'acx-batch-helper';
  bar.style.cssText = [
    'position:fixed',
    'top:14px',
    'right:14px',
    'z-index:999999',
    'background:#18181b',
    'color:#f4f4f5',
    'padding:12px 14px',
    'border-radius:10px',
    'border:1px solid #3f3f46',
    'box-shadow:0 10px 25px rgba(0,0,0,0.45)',
    'font-family:system-ui,-apple-system,sans-serif',
    'font-size:13px',
    'width:345px'
  ].join(';');

  bar.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <span style="font-weight:600;">ACX Batcher + 2s Audit</span>
      <div style="display:flex;gap:5px;">
        <button id="acx-next-btn" type="button" style="background:#1e3a8a;color:#dbeafe;border:1px solid #3b82f6;border-radius:5px;padding:2px 7px;font-size:11px;cursor:pointer;">Next</button>
        <button id="acx-pause-btn" type="button" style="background:#78350f;color:#fef3c7;border:1px solid #d97706;border-radius:5px;padding:2px 7px;font-size:11px;cursor:pointer;">Pause</button>
        <button id="acx-stop-btn" type="button" style="background:#7f1d1d;color:#fecaca;border:1px solid #dc2626;border-radius:5px;padding:2px 7px;font-size:11px;cursor:pointer;">Stop</button>
        <button id="acx-min-btn" type="button" style="background:#27272a;color:#e4e4e7;border:1px solid #52525b;border-radius:5px;padding:2px 7px;font-size:11px;cursor:pointer;">_</button>
      </div>
    </div>

    <div id="acx-body">
      <div style="font-size:12px;color:#a1a1aa;margin-bottom:8px;">
        File slots: ${allInputs.length} | Visible play buttons: ${initialPlayButtons.length}
      </div>

      <div style="display:flex;gap:8px;margin-bottom:8px;font-size:12px;color:#d4d4d8;">
        <label style="display:flex;align-items:center;gap:4px;">
          Start #:
          <input id="acx-start-slot" type="number" value="1" min="1" style="width:56px;background:#27272a;color:#fff;border:1px solid #52525b;border-radius:4px;padding:2px 6px;" />
        </label>
        <label style="display:flex;align-items:center;gap:4px;">
          Upload delay (ms):
          <input id="acx-upload-delay" type="number" value="5000" min="1000" step="500" style="width:74px;background:#27272a;color:#fff;border:1px solid #52525b;border-radius:4px;padding:2px 6px;" />
        </label>
      </div>

      <div style="border-top:1px solid #27272a;padding-top:8px;margin-bottom:8px;">
        <div style="font-size:12px;font-weight:600;color:#e4e4e7;margin-bottom:6px;">1. Batch Upload</div>
        <input id="acx-batch-files" type="file" multiple accept="audio/*,.mp3" style="font-size:12px;width:100%;margin-bottom:6px;" />
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#fde68a;">
          <input id="acx-dry-run" type="checkbox" checked />
          Dry run preview in Console
        </label>
      </div>

      <div style="border-top:1px solid #27272a;padding-top:8px;margin-bottom:8px;">
        <div style="font-size:12px;font-weight:600;color:#e4e4e7;margin-bottom:6px;">2. Post-Upload Spot Audit</div>
        <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#d4d4d8;">
          <label style="display:flex;align-items:center;gap:4px;">
            Listen (ms):
            <input id="acx-audit-ms" type="number" value="2200" min="1000" max="10000" step="200" style="width:72px;background:#27272a;color:#fff;border:1px solid #52525b;border-radius:4px;padding:2px 6px;" />
          </label>
          <button id="acx-audit-start" type="button" style="background:#1d4ed8;color:#eff6ff;border:1px solid #3b82f6;border-radius:5px;padding:4px 10px;font-size:12px;cursor:pointer;">Play 2s Each</button>
        </div>
      </div>
    </div>

    <div id="acx-status-log" style="font-size:12px;color:#93c5fd;min-height:20px;">
      Ready.
    </div>
  `;

  document.body.appendChild(bar);

  const bodyEl = document.getElementById('acx-body');
  const logEl = document.getElementById('acx-status-log');
  const pauseBtn = document.getElementById('acx-pause-btn');
  const stopBtn = document.getElementById('acx-stop-btn');
  const nextBtn = document.getElementById('acx-next-btn');
  const minBtn = document.getElementById('acx-min-btn');

  minBtn.addEventListener('click', () => {
    const collapsed = bodyEl.style.display === 'none';
    bodyEl.style.display = collapsed ? 'block' : 'none';
    minBtn.textContent = collapsed ? '_' : '+';
  });

  nextBtn.addEventListener('click', () => {
    stopActiveRow();
    skipCurrentWait = true;
  });

  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    if (paused) {
      stopActiveRow();
      logEl.textContent = 'Paused and stopped playback.';
    } else {
      logEl.textContent = 'Resuming...';
    }
  });

  stopBtn.addEventListener('click', () => {
    stopRequested = true;
    paused = false;
    pauseBtn.textContent = 'Pause';
    stopActiveRow();
    logEl.textContent = 'Stopped.';
  });

  document.getElementById('acx-batch-files').addEventListener('change', async (event) => {
    stopRequested = false;
    paused = false;
    pauseBtn.textContent = 'Pause';

    const files = Array.from(event.target.files).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );
    const startNum = Math.max(1, Number(document.getElementById('acx-start-slot').value) || 1);
    const delayMs = Math.max(1000, Number(document.getElementById('acx-upload-delay').value) || 5000);
    const isDryRun = document.getElementById('acx-dry-run').checked;

    const targets = allInputs.slice(startNum - 1);
    const count = Math.min(files.length, targets.length);
    if (!count) {
      logEl.textContent = 'No matching file slots or files selected.';
      return;
    }

    if (isDryRun) {
      console.table(
        Array.from({ length: count }, (_, i) => ({
          step: i + 1,
          slot: startNum + i,
          fileName: files[i].name
        }))
      );
      logEl.textContent = `Dry run: ${count} file(s) mapped in Console.`;
      return;
    }

    for (let i = 0; i < count; i++) {
      if (stopRequested) return;
      await waitWhilePaused(logEl);
      if (stopRequested) return;

      logEl.textContent = `[${i + 1}/${count}] Slot ${startNum + i} ← ${files[i].name}`;
      const dt = new DataTransfer();
      dt.items.add(files[i]);
      targets[i].files = dt.files;
      targets[i].dispatchEvent(new Event('change', { bubbles: true }));
      targets[i].dispatchEvent(new Event('input', { bubbles: true }));

      if (i < count - 1) await sleep(delayMs);
    }

    logEl.textContent = `Assigned ${count} file(s).`;
  });

  document.getElementById('acx-audit-start').addEventListener('click', async () => {
    stopRequested = false;
    paused = false;
    pauseBtn.textContent = 'Pause';

    let cursor = Math.max(0, (Number(document.getElementById('acx-start-slot').value) || 1) - 1);
    const listenMs = Math.max(1000, Number(document.getElementById('acx-audit-ms').value) || 2200);

    while (!stopRequested) {
      await waitWhilePaused(logEl);
      if (stopRequested) break;

      const liveButtons = findPlayButtonsOnPage();
      if (cursor >= liveButtons.length) {
        stopActiveRow();
        logEl.textContent = 'Spot audit complete.';
        return;
      }

      const btn = liveButtons[cursor];
      const label = getRowLabel(btn, cursor, liveButtons.length);

      stopActiveRow();
      btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await sleep(250);

      logEl.textContent = `Playing 2s: ${label} (#${cursor + 1}/${liveButtons.length})`;
      activePlayBtn = btn;
      btn.click();

      await sleep(listenMs);
      stopActiveRow();
      cursor += 1;
    }

    stopActiveRow();
    logEl.textContent = 'Spot audit stopped.';
  });
})();
