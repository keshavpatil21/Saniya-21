// Section 8: Finale with canvas fireworks and a replay button.
import { CONFIG } from '../config.js';
import { escapeHtml, launchConfetti, playTone } from '../utils/effects.js';

export function mountFinale(container, { onReplay }) {
  container.innerHTML = `
    <div class="card finale-card">
      <canvas id="fireworks-canvas" aria-hidden="true"></canvas>
      <div class="finale-content">
        <span class="badge">Chapter 07 · Finale</span>
        <h2 class="display-title">${escapeHtml(CONFIG.finale.title)}</h2>
        <p class="hand-note finale-sub">${escapeHtml(CONFIG.finale.subtitle)}</p>
        <div class="finale-actions">
          <button type="button" class="btn btn-soft" id="fw-burst-btn">🎆 Launch Fireworks</button>
          <button type="button" class="btn btn-primary" id="replay-btn">
            ↺ ${escapeHtml(CONFIG.finale.replayLabel)}
          </button>
        </div>
      </div>
    </div>

    <footer class="site-footer">
      <p class="hand-note">Happy birthday, Saniya — ${escapeHtml(CONFIG.person.signature)}</p>
      <p class="muted tiny-note">${escapeHtml(CONFIG.person.birthdayDate)} · Private birthday keepsake</p>
    </footer>
  `;

  const canvas = container.querySelector('#fireworks-canvas');
  const ctx = canvas.getContext('2d');
  const colors = ['#ff8fb1', '#ffc2d4', '#f4c678', '#f5a623', '#fff4e6'];
  const sparks = [];
  let lastBurst = 0;

  const resize = () => {
    canvas.width = canvas.offsetWidth || 640;
    canvas.height = canvas.offsetHeight || 360;
  };
  resize();
  window.addEventListener('resize', resize);

  const burst = (cx, cy) => {
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + Math.random() * 0.15;
      const spd = 1.6 + Math.random() * 3.1;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 4 === 0 ? '#fff6e8' : color,
        alpha: 1,
        r: 1.8 + Math.random() * 1.6,
      });
    }
  };

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && ctx) {
    const loop = (now) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = 'rgba(24, 12, 36, 0.2)';
      ctx.fillRect(0, 0, w, h);

      if (now - lastBurst > 950) {
        lastBurst = now;
        burst(w * (0.18 + Math.random() * 0.64), h * (0.16 + Math.random() * 0.42));
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.032;
        s.vx *= 0.985;
        s.alpha -= 0.014;
        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  container.querySelector('#fw-burst-btn').addEventListener('click', () => {
    playTone('win');
    burst(canvas.width * 0.3, canvas.height * 0.32);
    burst(canvas.width * 0.7, canvas.height * 0.3);
    burst(canvas.width * 0.5, canvas.height * 0.24);
    launchConfetti({ count: 70, originY: 0.45 });
  });

  container.querySelector('#replay-btn').addEventListener('click', () => {
    playTone('chime');
    onReplay?.();
  });
}
