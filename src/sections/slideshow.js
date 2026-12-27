// Section 4: "Happy 21st, Saniya" slideshow with play/pause, arrows & touch swipe.
import { CONFIG } from '../config.js';
import { escapeHtml } from '../utils/effects.js';

export function mountSlideshow(container, { photos, onOpenPhoto }) {
  if (!photos.length) {
    container.innerHTML = `<div class="card"><p class="muted">No photos extracted yet.</p></div>`;
    return;
  }

  // Pick 7 random photos for Chapter 03
  const pool = [...photos];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const slides = pool.slice(0, Math.min(7, pool.length));

  let current = 0;
  let playing = true;
  let timerId = null;

  container.innerHTML = `
    <div class="section-head">
      <span class="badge">Chapter 03 · Slideshow</span>
      <h2 class="section-title">${escapeHtml(CONFIG.slideshow.title)}</h2>
      <p class="muted">${escapeHtml(CONFIG.slideshow.subtitle)}</p>
    </div>

    <div class="card slideshow-card">
      <div class="slide-frame" id="slide-frame" role="button" tabindex="0" aria-label="Open current photo full screen">
        <img id="slide-img" src="${slides[0].thumb}" alt="Saniya memory 1" />
        <span class="slide-counter" id="slide-counter">1 / ${slides.length}</span>
      </div>

      <p class="hand-note slide-caption" id="slide-caption">
        “${escapeHtml(CONFIG.captions[0])}”
      </p>

      <div class="slide-controls">
        <button type="button" class="btn btn-soft" id="slide-prev" aria-label="Previous photo">‹ Prev</button>
        <button type="button" class="btn btn-primary" id="slide-toggle">⏸ Pause</button>
        <button type="button" class="btn btn-soft" id="slide-next" aria-label="Next photo">Next ›</button>
      </div>
    </div>
  `;

  const imgEl = container.querySelector('#slide-img');
  const frameEl = container.querySelector('#slide-frame');
  const counterEl = container.querySelector('#slide-counter');
  const captionEl = container.querySelector('#slide-caption');
  const toggleBtn = container.querySelector('#slide-toggle');

  const show = (index) => {
    current = (index + slides.length) % slides.length;
    const p = slides[current];
    imgEl.classList.add('is-fading');
    window.setTimeout(() => {
      imgEl.src = p.thumb;
      imgEl.alt = `Memory ${current + 1}`;
      imgEl.classList.remove('is-fading');
    }, 120);
    counterEl.textContent = `${current + 1} / ${slides.length}`;
    captionEl.textContent = `“${CONFIG.captions[current % CONFIG.captions.length]}”`;

    // Preload next thumbnail softly
    const next = slides[(current + 1) % slides.length];
    const preload = new Image();
    preload.src = next.thumb;
  };

  const restartTimer = () => {
    if (timerId !== null) window.clearInterval(timerId);
    if (playing && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timerId = window.setInterval(() => show(current + 1), 3200);
    }
  };

  container.querySelector('#slide-prev').addEventListener('click', () => {
    show(current - 1);
    restartTimer();
  });
  container.querySelector('#slide-next').addEventListener('click', () => {
    show(current + 1);
    restartTimer();
  });
  toggleBtn.addEventListener('click', () => {
    playing = !playing;
    toggleBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
    if (playing) restartTimer();
    else if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  });

  frameEl.addEventListener('click', () => onOpenPhoto(slides[current]));
  frameEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenPhoto(slides[current]);
    }
  });

  // Simple mobile swipe support
  let startX = null;
  frameEl.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
  }, { passive: true });
  frameEl.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) {
      show(dx < 0 ? current + 1 : current - 1);
      restartTimer();
    }
    startX = null;
  });

  restartTimer();
}
