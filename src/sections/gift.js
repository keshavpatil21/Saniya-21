// Section 2: "Tap to open your gift, Sahibaa" button that starts the song, with play/pause.
import { CONFIG } from '../config.js';
import { escapeHtml, getAudio, launchConfetti, playTone } from '../utils/effects.js';

export function mountGift(container, { audioInfo, onOpen, onTogglePlay }) {
  const hasAudio = Boolean(audioInfo && audioInfo.file);

  container.innerHTML = `
    <div class="section-head">
      <span class="badge">Chapter 01 · Your Gift</span>
      <h2 class="section-title">A Little Surprise</h2>
      <p class="muted">Best enjoyed with the sound turned on.</p>
    </div>

    <div class="card gift-card">
      <div class="gift-icon" id="gift-icon" aria-hidden="true">🎁</div>
      <p class="hand-note" id="gift-note">
        ${escapeHtml(hasAudio ? `Ready to play your song (${audioInfo.originalName}).` : 'Add an audio file to assets/song/ anytime.')}
      </p>
      <div class="gift-actions">
        <button type="button" class="btn btn-primary" id="open-gift-btn">
          ${escapeHtml(CONFIG.gift.buttonLabel)}
        </button>
        <button type="button" class="btn btn-soft hidden" id="gift-play-btn" aria-pressed="false">
          ⏸ Pause Music
        </button>
      </div>
      <p class="muted tiny-note hidden" id="audio-status"></p>
    </div>
  `;

  const openBtn = container.querySelector('#open-gift-btn');
  const playBtn = container.querySelector('#gift-play-btn');
  const noteEl = container.querySelector('#gift-note');
  const iconEl = container.querySelector('#gift-icon');
  const statusEl = container.querySelector('#audio-status');

  let opened = false;

  const syncPlayButton = () => {
    const audio = getAudio();
    if (!audio || !opened) return;
    const playing = !audio.paused;
    playBtn.textContent = playing ? '⏸ Pause Song' : '▶ Play Song';
    playBtn.setAttribute('aria-pressed', String(playing));
  };

  openBtn.addEventListener('click', async () => {
    opened = true;
    iconEl.classList.add('opened');
    iconEl.textContent = '✨';
    noteEl.textContent = CONFIG.gift.openedNote;
    openBtn.classList.add('hidden');
    playBtn.classList.remove('hidden');

    playTone('chime');
    launchConfetti({ count: 95, originY: 0.48 });

    const audio = getAudio();
    if (audio) {
      try {
        await audio.play();
        statusEl.classList.add('hidden');
      } catch {
        statusEl.textContent = 'Tap "Play Song" if your browser paused autoplay.';
        statusEl.classList.remove('hidden');
      }
      syncPlayButton();
    }

    onOpen?.();
  });

  playBtn.addEventListener('click', () => {
    onTogglePlay?.();
    syncPlayButton();
  });

  return { syncPlayButton };
}
