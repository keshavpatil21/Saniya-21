// Section 3: Cake with 21 candles to tap, then confetti.
import { CONFIG } from '../config.js';
import { escapeHtml, launchConfetti, playTone } from '../utils/effects.js';

export function mountCake(container) {
  const total = CONFIG.cake.totalCandles;
  const lit = new Array(total).fill(true);

  const renderCandles = () =>
    lit
      .map(
        (isLit, idx) => `
          <button
            type="button"
            class="candle-btn ${isLit ? 'lit' : 'out'}"
            data-candle="${idx}"
            aria-label="Candle ${idx + 1} ${isLit ? 'lit, tap to blow out' : 'blown out'}"
          >
            <span class="flame" aria-hidden="true"></span>
            <span class="wick" aria-hidden="true"></span>
            <span class="wax" aria-hidden="true"></span>
            <span class="candle-num">${idx + 1}</span>
          </button>
        `
      )
      .join('');

  container.innerHTML = `
    <div class="section-head">
      <span class="badge">Chapter 02 · Make a Wish</span>
      <h2 class="section-title">${escapeHtml(CONFIG.cake.title)}</h2>
      <p class="muted">${escapeHtml(CONFIG.cake.subtitle)}</p>
    </div>

    <div class="card cake-card">
      <div class="cake-stage">
        <div class="candles-row" id="candles-row">${renderCandles()}</div>
        <div class="cake-top" aria-hidden="true">
          <div class="frosting-drips"></div>
        </div>
        <div class="cake-base" aria-hidden="true">
          <span class="cake-label">21 · Saniya</span>
        </div>
        <div class="cake-plate" aria-hidden="true"></div>
      </div>

      <p class="hand-note cake-status" id="cake-status">
        ${total} candles glowing — tap them one by one.
      </p>

      <div class="cake-actions">
        <button type="button" class="btn btn-soft" id="blow-all-btn">Blow all out</button>
        <button type="button" class="btn btn-soft" id="relight-btn">Relight</button>
      </div>
    </div>
  `;

  const row = container.querySelector('#candles-row');
  const statusEl = container.querySelector('#cake-status');
  const blowAllBtn = container.querySelector('#blow-all-btn');
  const relightBtn = container.querySelector('#relight-btn');

  const checkAllOut = (celebrate = true) => {
    const remaining = lit.filter(Boolean).length;
    if (remaining === 0) {
      statusEl.textContent = CONFIG.cake.allBlownMessage;
      statusEl.classList.add('celebrate');
      if (celebrate) {
        playTone('win');
        launchConfetti({ count: 130, originY: 0.52 });
        window.setTimeout(() => launchConfetti({ count: 70, originY: 0.38 }), 320);
      }
    } else {
      statusEl.classList.remove('celebrate');
      statusEl.textContent = `${remaining} candle${remaining === 1 ? '' : 's'} left — keep tapping!`;
    }
  };

  row.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-candle]');
    if (!btn) return;
    const idx = Number(btn.dataset.candle);
    if (!lit[idx]) return;
    lit[idx] = false;
    btn.classList.remove('lit');
    btn.classList.add('out');
    btn.setAttribute('aria-label', `Candle ${idx + 1} blown out`);
    playTone('pop');
    checkAllOut(true);
  });

  blowAllBtn.addEventListener('click', () => {
    const hadLit = lit.some(Boolean);
    lit.fill(false);
    row.querySelectorAll('.candle-btn').forEach((btn, i) => {
      btn.classList.remove('lit');
      btn.classList.add('out');
      btn.setAttribute('aria-label', `Candle ${i + 1} blown out`);
    });
    checkAllOut(hadLit);
  });

  relightBtn.addEventListener('click', () => {
    lit.fill(true);
    row.querySelectorAll('.candle-btn').forEach((btn, i) => {
      btn.classList.remove('out');
      btn.classList.add('lit');
      btn.setAttribute('aria-label', `Candle ${i + 1} lit, tap to blow out`);
    });
    playTone('chime');
    checkAllOut(false);
  });
}
