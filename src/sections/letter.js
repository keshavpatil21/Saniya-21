// Section 7: The exact letter with a gentle typing effect.
import { CONFIG } from '../config.js';
import { escapeHtml, playTone } from '../utils/effects.js';

export function mountLetter(container) {
  const fullText = CONFIG.letter.text.trim();
  let timerId = null;
  let pos = 0;

  container.innerHTML = `
    <div class="section-head">
      <span class="badge">Chapter 06 · For Sahibaa</span>
      <h2 class="section-title">${escapeHtml(CONFIG.letter.title)}</h2>
      <p class="muted">Read it slowly.</p>
    </div>

    <article class="letter-paper">
      <p class="letter-text" id="letter-text" aria-live="polite"></p>
      <div class="letter-actions">
        <button type="button" class="btn btn-soft btn-sm" id="letter-start">Start typing</button>
        <button type="button" class="btn btn-soft btn-sm" id="letter-full">Show full letter</button>
      </div>
    </article>
  `;

  const textEl = container.querySelector('#letter-text');
  const startBtn = container.querySelector('#letter-start');
  const fullBtn = container.querySelector('#letter-full');

  const stopTimer = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };

  const typeNext = () => {
    if (pos >= fullText.length) {
      textEl.textContent = fullText;
      startBtn.textContent = 'Replay typing';
      return;
    }
    pos++;
    textEl.textContent = fullText.slice(0, pos) + '|';
    const ch = fullText[pos - 1];
    const delay = ch === '\n' ? 220 : ch === '.' || ch === ':' ? 140 : 24;
    timerId = window.setTimeout(typeNext, delay);
  };

  const startTyping = () => {
    stopTimer();
    pos = 0;
    startBtn.textContent = 'Replay typing';
    playTone('chime');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      textEl.textContent = fullText;
      return;
    }
    typeNext();
  };

  startBtn.addEventListener('click', startTyping);
  fullBtn.addEventListener('click', () => {
    stopTimer();
    pos = fullText.length;
    textEl.textContent = fullText;
    startBtn.textContent = 'Replay typing';
  });

  // Automatically begin typing once she scrolls down to the letter
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startTyping();
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(container);
  } else {
    startTyping();
  }
}
