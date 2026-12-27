// Section 5: Polaroid gallery & collage with all photos, tap to view full screen.
import { CONFIG } from '../config.js';
import { escapeHtml } from '../utils/effects.js';

export function mountGallery(container, { photos }) {
  // Show 30 photos in Chapter 04 polaroid gallery & collage
  const displayed = photos.slice(0, Math.min(30, photos.length));
  let view = 'polaroid';
  let activeIndex = -1;

  container.innerHTML = `
    <div class="section-head">
      <span class="badge">Chapter 04 · ${displayed.length} Memories</span>
      <h2 class="section-title">${escapeHtml(CONFIG.gallery.title)}</h2>
      <p class="muted">${escapeHtml(CONFIG.gallery.subtitle)}</p>
      <div class="toggle-pills" role="tablist" aria-label="Gallery layout">
        <button type="button" class="pill active" data-view="polaroid" role="tab" aria-selected="true">Polaroids</button>
        <button type="button" class="pill" data-view="collage" role="tab" aria-selected="false">Collage</button>
      </div>
    </div>

    <div id="gallery-wrap" class="polaroid-grid"></div>

    <div class="lightbox hidden" id="lightbox" role="dialog" aria-modal="true" aria-label="Full screen photo viewer">
      <button type="button" class="lb-close" id="lb-close" aria-label="Close">×</button>
      <button type="button" class="lb-nav lb-prev" id="lb-prev" aria-label="Previous photo">‹</button>
      <figure class="lb-figure">
        <img id="lb-img" src="" alt="Full screen photo" />
        <figcaption>
          <div class="lb-count" id="lb-count"></div>
          <p class="hand-note lb-caption" id="lb-caption"></p>
        </figcaption>
      </figure>
      <button type="button" class="lb-nav lb-next" id="lb-next" aria-label="Next photo">›</button>
    </div>
  `;

  const wrapEl = container.querySelector('#gallery-wrap');
  const lightbox = container.querySelector('#lightbox');
  const lbImg = container.querySelector('#lb-img');
  const lbCount = container.querySelector('#lb-count');
  const lbCaption = container.querySelector('#lb-caption');

  const renderGrid = () => {
    wrapEl.className = view === 'polaroid' ? 'polaroid-grid' : 'collage-grid';
    if (view === 'polaroid') {
      wrapEl.innerHTML = displayed
        .map((p, idx) => {
          const tilt = ((idx % 5) - 2) * 1.4;
          const cap = CONFIG.captions[idx % CONFIG.captions.length];
          return `
            <button
              type="button"
              class="polaroid"
              data-idx="${idx}"
              style="--tilt:${tilt}deg"
              aria-label="View photo ${idx + 1} full screen"
            >
              <div class="polaroid-img">
                <img src="${p.thumb}" alt="Photo ${idx + 1}" loading="lazy" decoding="async" />
              </div>
              <span class="polaroid-cap">${escapeHtml(cap)}</span>
            </button>
          `;
        })
        .join('');
    } else {
      wrapEl.innerHTML = displayed
        .map(
          (p, idx) => `
            <button
              type="button"
              class="collage-tile"
              data-idx="${idx}"
              aria-label="View photo ${idx + 1} full screen"
            >
              <img src="${p.thumb}" alt="Photo ${idx + 1}" loading="lazy" decoding="async" />
            </button>
          `
        )
        .join('');
    }
  };

  const openPhoto = (idx) => {
    if (!displayed.length) return;
    activeIndex = (idx + displayed.length) % displayed.length;
    const p = displayed[activeIndex];
    const targetIdx = activeIndex;
    lbImg.src = p.thumb;
    const full = new Image();
    full.onload = () => {
      if (activeIndex === targetIdx) {
        lbImg.src = p.file;
      }
    };
    full.src = p.file;
    lbImg.alt = `Photo ${activeIndex + 1}`;
    lbCount.textContent = `${activeIndex + 1} / ${displayed.length}`;
    lbCaption.textContent = `“${CONFIG.captions[activeIndex % CONFIG.captions.length]}”`;
    lightbox.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  };

  const openPhotoItem = (photo) => {
    if (!photo) return;
    const found = displayed.findIndex((item) => item.id === photo.id);
    if (found >= 0) {
      openPhoto(found);
      return;
    }
    activeIndex = -1;
    lbImg.src = photo.thumb;
    const full = new Image();
    full.onload = () => {
      if (activeIndex === -1) lbImg.src = photo.file;
    };
    full.src = photo.file;
    lbImg.alt = `Photo ${photo.id}`;
    lbCount.textContent = `Slideshow · #${photo.id}`;
    lbCaption.textContent = `“${CONFIG.captions[(photo.id - 1) % CONFIG.captions.length]}”`;
    lightbox.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    lightbox.classList.add('hidden');
    document.body.style.overflow = '';
  };

  container.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      view = btn.dataset.view;
      container.querySelectorAll('[data-view]').forEach((b) => {
        const active = b.dataset.view === view;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderGrid();
    });
  });

  wrapEl.addEventListener('click', (e) => {
    const item = e.target.closest('[data-idx]');
    if (!item) return;
    openPhoto(Number(item.dataset.idx));
  });

  container.querySelector('#lb-close').addEventListener('click', closeLightbox);
  container.querySelector('#lb-prev').addEventListener('click', () => openPhoto(activeIndex - 1));
  container.querySelector('#lb-next').addEventListener('click', () => openPhoto(activeIndex + 1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  window.addEventListener('keydown', (e) => {
    if (lightbox.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openPhoto(activeIndex - 1);
    if (e.key === 'ArrowRight') openPhoto(activeIndex + 1);
  });

  // Mobile swipe inside lightbox
  let sx = null;
  lightbox.addEventListener('touchstart', (e) => {
    sx = e.touches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    if (sx === null || lightbox.classList.contains('hidden')) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 45) openPhoto(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    sx = null;
  });

  renderGrid();

  return { openPhoto, openPhotoItem };
}
