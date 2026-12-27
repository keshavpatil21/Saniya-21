// Section 1: Countdown to 1 Jan 2027 00:00 IST (unlocks only at midnight IST)
import { CONFIG } from '../config.js';
import { escapeHtml } from '../utils/effects.js';

export function shouldSkipCountdown() {
  return Date.now() >= new Date(CONFIG.person.unlockIso).getTime();
}

function getRemaining(targetMs) {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, mins: 0, secs: 0, done: true };
  }
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    mins: Math.floor((diff / 60000) % 60),
    secs: Math.floor((diff / 1000) % 60),
    done: false,
  };
}

export function mountCountdown(container, { onUnlock }) {
  const targetMs = new Date(CONFIG.person.unlockIso).getTime();

  container.className = 'countdown-overlay';
  container.innerHTML = `
    <div class="card countdown-card">
      <span class="badge">${escapeHtml(CONFIG.countdown.eyebrow)}</span>
      <h1 class="display-title">${escapeHtml(CONFIG.countdown.title)}</h1>
      <p class="hand-note">For ${escapeHtml(CONFIG.person.nicknames[0])} &amp; ${escapeHtml(CONFIG.person.nicknames[1])}</p>

      <div class="countdown-grid" role="timer" aria-live="polite">
        <div class="time-box"><span class="time-val" data-unit="days">00</span><span class="time-lbl">Days</span></div>
        <div class="time-box"><span class="time-val" data-unit="hours">00</span><span class="time-lbl">Hours</span></div>
        <div class="time-box"><span class="time-val" data-unit="mins">00</span><span class="time-lbl">Mins</span></div>
        <div class="time-box"><span class="time-val" data-unit="secs">00</span><span class="time-lbl">Secs</span></div>
      </div>

      <p class="muted small-note">Unlocks automatically on ${escapeHtml(CONFIG.person.birthdayDate)} at 00:00 IST</p>
      <p class="muted tiny-note">${escapeHtml(CONFIG.countdown.subtitle)}</p>
    </div>
  `;

  let timerId = null;

  const update = () => {
    const t = getRemaining(targetMs);
    container.querySelector('[data-unit="days"]').textContent = String(t.days).padStart(2, '0');
    container.querySelector('[data-unit="hours"]').textContent = String(t.hours).padStart(2, '0');
    container.querySelector('[data-unit="mins"]').textContent = String(t.mins).padStart(2, '0');
    container.querySelector('[data-unit="secs"]').textContent = String(t.secs).padStart(2, '0');
    if (t.done) {
      cleanup();
      onUnlock();
    }
  };

  const cleanup = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  update();
  timerId = window.setInterval(update, 1000);

  return cleanup;
}
