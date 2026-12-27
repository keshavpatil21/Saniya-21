// Main orchestrator for the simple, upgrade-ready birthday website.
// Each section lives in its own file inside src/sections/.

import { CONFIG } from './config.js';
import { getAudio, initMusic } from './utils/effects.js';
import { mountCountdown, shouldSkipCountdown } from './sections/countdown.js';
import { mountGift } from './sections/gift.js';
import { mountCake } from './sections/cake.js';
import { mountSlideshow } from './sections/slideshow.js';
import { mountGallery } from './sections/gallery.js';
import { mountGames } from './sections/games.js';
import { mountLetter } from './sections/letter.js';
import { mountFinale } from './sections/finale.js';

function withBase(path) {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const base = import.meta.env.BASE_URL || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${path.replace(/^\/+/, '')}`;
}

async function loadManifest() {
  const res = await fetch(withBase('photos/manifest.json'), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`manifest.json returned ${res.status}`);
  const data = await res.json();
  if (data.audio?.file) {
    data.audio.file = withBase(data.audio.file);
  }
  if (Array.isArray(data.photos)) {
    data.photos = data.photos.map((p) => ({
      ...p,
      file: withBase(p.file),
      thumb: withBase(p.thumb),
    }));
  }
  return data;
}

async function init() {
  const countdownEl = document.getElementById('sec-countdown');
  const mainEl = document.getElementById('app-main');
  const musicBar = document.getElementById('music-bar');
  const musicLabel = document.getElementById('music-label');
  const musicToggleBtn = document.getElementById('music-toggle-btn');

  let manifest;
  try {
    manifest = await loadManifest();
  } catch (err) {
    mainEl.classList.remove('hidden');
    document.getElementById('sec-gift').innerHTML = `
      <div class="card">
        <h2 class="section-title">Setup needed</h2>
        <p class="muted">Could not load <code>public/photos/manifest.json</code> (${err.message}). Run <code>npm run extract</code> first.</p>
      </div>
    `;
    return;
  }

  const photos = manifest.photos || [];
  const audioInfo = manifest.audio || null;
  if (audioInfo?.file) {
    initMusic(audioInfo.file);
  }

  let giftApi = null;

  const syncMusicUI = () => {
    const audio = getAudio();
    if (!audio) return;
    const playing = !audio.paused;
    musicLabel.textContent = playing ? 'Song playing' : 'Song paused';
    musicToggleBtn.textContent = playing ? 'Pause' : 'Play';
    musicBar.classList.toggle('is-paused', !playing);
    giftApi?.syncPlayButton();
  };

  const toggleMusic = async () => {
    const audio = getAudio();
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        // ignore
      }
    } else {
      audio.pause();
    }
    syncMusicUI();
  };

  musicToggleBtn.addEventListener('click', toggleMusic);

  const startExperience = () => {
    countdownEl.classList.add('hidden');
    countdownEl.innerHTML = '';
    mainEl.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'auto' });

    const galleryApi = mountGallery(document.getElementById('sec-gallery'), { photos });

    giftApi = mountGift(document.getElementById('sec-gift'), {
      audioInfo,
      onOpen: () => {
        if (audioInfo?.file) {
          musicBar.classList.remove('hidden');
          const audio = getAudio();
          audio?.addEventListener('play', syncMusicUI);
          audio?.addEventListener('pause', syncMusicUI);
          syncMusicUI();
        }
      },
      onTogglePlay: toggleMusic,
    });

    mountCake(document.getElementById('sec-cake'));
    mountSlideshow(document.getElementById('sec-slideshow'), {
      photos,
      onOpenPhoto: (photo) => galleryApi.openPhotoItem(photo),
    });
    mountGames(document.getElementById('sec-games'), { photos });
    mountLetter(document.getElementById('sec-letter'));
    mountFinale(document.getElementById('sec-finale'), {
      onReplay: () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  };

  document.title = `${CONFIG.person.name} · ${CONFIG.person.age} — Happy Birthday, ${CONFIG.person.nicknames[0]}`;

  if (shouldSkipCountdown()) {
    startExperience();
  } else {
    countdownEl.classList.remove('hidden');
    mountCountdown(countdownEl, { onUnlock: startExperience });
  }
}

init();
