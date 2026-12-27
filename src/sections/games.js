// Section 6: Games — Memory Match, Catch the Rasmalai, Quiz, Pop 21 Balloons (21 reasons).
import { CONFIG } from '../config.js';
import { escapeHtml, launchConfetti, playTone } from '../utils/effects.js';

export function mountGames(container, { photos }) {
  container.innerHTML = `
    <div class="section-head">
      <span class="badge">Chapter 05 · Mini Arcade</span>
      <h2 class="section-title">Play a Little</h2>
      <p class="muted">Four quick games made for Saniya's 21st.</p>
      <div class="toggle-pills" role="tablist" aria-label="Birthday games">
        <button type="button" class="pill active" data-game="memory">Memory Match</button>
        <button type="button" class="pill" data-game="catch">Catch the Rasmalai</button>
        <button type="button" class="pill" data-game="quiz">Quiz</button>
        <button type="button" class="pill" data-game="balloons">Pop 21 Balloons</button>
      </div>
    </div>

    <div class="card game-stage" id="game-stage"></div>
  `;

  const stage = container.querySelector('#game-stage');
  let stopCatchLoop = null;

  const stopActiveLoops = () => {
    if (stopCatchLoop) {
      stopCatchLoop();
      stopCatchLoop = null;
    }
  };

  // --- 1. Memory Match ---
  const renderMemory = () => {
    stopActiveLoops();
    const pool = photos.slice(0, Math.min(6, photos.length));
    let deck = [];
    pool.forEach((p, i) => {
      deck.push({ uid: `${i}a`, pair: i, thumb: p.thumb, matched: false });
      deck.push({ uid: `${i}b`, pair: i, thumb: p.thumb, matched: false });
    });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    let open = [];
    let moves = 0;
    let locked = false;

    stage.innerHTML = `
      <div class="game-top">
        <span>Pairs: <strong id="mem-pairs">0</strong>/${pool.length}</span>
        <span>Moves: <strong id="mem-moves">0</strong></span>
        <button type="button" class="btn btn-soft btn-sm" id="mem-reset">Shuffle</button>
      </div>
      <div class="memory-grid" id="mem-grid">
        ${deck
          .map(
            (c) => `
              <button type="button" class="mem-card" data-uid="${c.uid}" aria-label="Memory card">
                <span class="mem-back">✦</span>
                <img src="${c.thumb}" alt="" loading="lazy" />
              </button>
            `
          )
          .join('')}
      </div>
      <p class="hand-note game-msg" id="mem-msg">Match all ${pool.length} pairs of memories.</p>
    `;

    const grid = stage.querySelector('#mem-grid');
    const pairsEl = stage.querySelector('#mem-pairs');
    const movesEl = stage.querySelector('#mem-moves');
    const msgEl = stage.querySelector('#mem-msg');

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.mem-card');
      if (!btn || locked) return;
      const card = deck.find((c) => c.uid === btn.dataset.uid);
      if (!card || card.matched || open.includes(card.uid)) return;

      btn.classList.add('revealed');
      open.push(card.uid);
      playTone('pop');

      if (open.length === 2) {
        moves++;
        movesEl.textContent = String(moves);
        const first = deck.find((c) => c.uid === open[0]);
        if (first && first.pair === card.pair) {
          first.matched = true;
          card.matched = true;
          stage
            .querySelectorAll(`[data-uid="${first.uid}"],[data-uid="${card.uid}"]`)
            .forEach((el) => el.classList.add('matched'));
          open = [];
          const donePairs = deck.filter((c) => c.matched).length / 2;
          pairsEl.textContent = String(donePairs);
          playTone('chime');
          if (donePairs === pool.length) {
            msgEl.textContent = `You matched them all in ${moves} moves!`;
            playTone('win');
            launchConfetti({ count: 75 });
          }
        } else {
          locked = true;
          const prevOpen = [...open];
          window.setTimeout(() => {
            prevOpen.forEach((uid) => {
              const el = stage.querySelector(`[data-uid="${uid}"]`);
              el?.classList.remove('revealed');
            });
            open = [];
            locked = false;
          }, 650);
        }
      }
    });

    stage.querySelector('#mem-reset').addEventListener('click', renderMemory);
  };

  // --- 2. Catch the Rasmalai (pure canvas) ---
  const renderCatch = () => {
    stopActiveLoops();
    stage.innerHTML = `
      <div class="game-top">
        <span>Score: <strong id="catch-score">0</strong></span>
        <span>Time: <strong id="catch-time">25</strong>s</span>
      </div>
      <div class="catch-box">
        <canvas id="catch-canvas" width="340" height="360"></canvas>
        <div class="catch-overlay" id="catch-overlay">
          <p class="hand-note" id="catch-msg">Catch the rasmalai (+2) and petals (+1). Dodge chilies (-2)!</p>
          <button type="button" class="btn btn-primary" id="catch-start">Start Game</button>
        </div>
      </div>
    `;

    const canvas = stage.querySelector('#catch-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = stage.querySelector('#catch-overlay');
    const scoreEl = stage.querySelector('#catch-score');
    const timeEl = stage.querySelector('#catch-time');
    const msgEl = stage.querySelector('#catch-msg');
    const startBtn = stage.querySelector('#catch-start');

    let rafId = null;
    let spawnTimer = null;
    let clockTimer = null;
    let running = false;
    let score = 0;
    let timeLeft = 25;
    let basketX = 170;
    let items = [];
    let tickCount = 0;

    const cleanup = () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (spawnTimer) window.clearInterval(spawnTimer);
      if (clockTimer) window.clearInterval(clockTimer);
      rafId = spawnTimer = clockTimer = null;
    };
    stopCatchLoop = cleanup;

    const drawIdle = () => {
      const g = ctx.createLinearGradient(0, 0, 0, 360);
      g.addColorStop(0, '#1e0c30');
      g.addColorStop(1, '#63264e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 340, 360);
    };
    drawIdle();

    const moveBasket = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      basketX = Math.max(44, Math.min(296, ((clientX - rect.left) / rect.width) * 340));
    };

    canvas.addEventListener('pointermove', (e) => moveBasket(e.clientX));
    canvas.addEventListener('pointerdown', (e) => moveBasket(e.clientX));

    const startGame = () => {
      cleanup();
      running = true;
      score = 0;
      timeLeft = 25;
      items = [];
      tickCount = 0;
      scoreEl.textContent = '0';
      timeEl.textContent = '25';
      overlay.classList.add('hidden');
      playTone('chime');

      spawnTimer = window.setInterval(() => {
        tickCount++;
        const kind = tickCount % 5 === 0 ? 'chili' : tickCount % 3 === 0 ? 'petal' : 'rasmalai';
        items.push({
          x: 24 + Math.random() * 292,
          y: -18,
          vy: 2.3 + Math.random() * 1.9,
          kind,
        });
      }, 600);

      clockTimer = window.setInterval(() => {
        timeLeft--;
        timeEl.textContent = String(Math.max(0, timeLeft));
        if (timeLeft <= 0) {
          cleanup();
          msgEl.textContent = `Time's up! Final score: ${score}`;
          startBtn.textContent = 'Play Again';
          overlay.classList.remove('hidden');
          playTone('win');
          if (score >= 10) launchConfetti({ count: 70 });
        }
      }, 1000);

      const loop = () => {
        if (!running) return;
        drawIdle();

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += it.vy;

          if (it.y > 312 && it.y < 344 && Math.abs(it.x - basketX) < 50) {
            if (it.kind === 'rasmalai') {
              score += 2;
              playTone('chime');
            } else if (it.kind === 'petal') {
              score += 1;
              playTone('pop');
            } else {
              score = Math.max(0, score - 2);
              playTone('pop');
            }
            scoreEl.textContent = String(score);
            items.splice(i, 1);
            continue;
          }
          if (it.y > 380) {
            items.splice(i, 1);
            continue;
          }

          if (it.kind === 'rasmalai') {
            ctx.fillStyle = '#fff2d2';
            ctx.beginPath();
            ctx.arc(it.x, it.y, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f4c678';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#e58e26';
            ctx.beginPath();
            ctx.arc(it.x - 4, it.y - 2, 2.2, 0, Math.PI * 2);
            ctx.arc(it.x + 3, it.y + 3, 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.font = '22px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(it.kind === 'petal' ? '🌸' : '🌶️', it.x, it.y);
          }
        }

        // Plate / basket
        ctx.fillStyle = '#f4c678';
        ctx.beginPath();
        ctx.roundRect(basketX - 42, 322, 84, 20, 10);
        ctx.fill();
        ctx.strokeStyle = '#fff4e6';
        ctx.lineWidth = 2;
        ctx.stroke();

        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    };

    startBtn.addEventListener('click', startGame);
  };

  // --- 3. Quiz (editable placeholders from config.js) ---
  const renderQuiz = () => {
    stopActiveLoops();
    let step = 0;
    let score = 0;
    let locked = false;

    const draw = () => {
      if (step >= CONFIG.quizQuestions.length) {
        stage.innerHTML = `
          <div class="quiz-box" style="text-align:center;">
            <div class="quiz-score">${score} / ${CONFIG.quizQuestions.length}</div>
            <p class="hand-note">
              ${score >= 4 ? 'Certified bestie!' : 'Still my favorite person — score does not count.'}
            </p>
            <p class="muted tiny-note">Edit these placeholder questions anytime in <code>src/config.js</code>.</p>
            <button type="button" class="btn btn-primary" id="quiz-retry">Retake Quiz</button>
          </div>
        `;
        stage.querySelector('#quiz-retry').addEventListener('click', renderQuiz);
        return;
      }

      const q = CONFIG.quizQuestions[step];
      stage.innerHTML = `
        <div class="quiz-box">
          <div class="game-top">
            <span>Question ${step + 1} / ${CONFIG.quizQuestions.length}</span>
            <span>Score: <strong>${score}</strong></span>
          </div>
          <h3 class="quiz-q">${escapeHtml(q.question)}</h3>
          <div class="quiz-opts">
            ${q.options
              .map(
                (opt, i) => `
                  <button type="button" class="quiz-opt" data-opt="${i}">${escapeHtml(opt)}</button>
                `
              )
              .join('')}
          </div>
          <p class="muted tiny-note">${escapeHtml(q.note)}</p>
        </div>
      `;

      stage.querySelector('.quiz-opts').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-opt]');
        if (!btn || locked) return;
        locked = true;
        const idx = Number(btn.dataset.opt);
        const correct = idx === q.answerIndex;
        if (correct) {
          score++;
          btn.classList.add('correct');
          playTone('chime');
        } else {
          btn.classList.add('wrong');
          stage.querySelector(`[data-opt="${q.answerIndex}"]`)?.classList.add('correct');
          playTone('pop');
        }
        window.setTimeout(() => {
          step++;
          locked = false;
          draw();
        }, 780);
      });
    };

    draw();
  };

  // --- 4. Pop 21 Balloons (21 reasons) ---
  const renderBalloons = () => {
    stopActiveLoops();
    const popped = new Set();
    const colors = ['#ff8fb1', '#f4c678', '#f5a623', '#ff7096', '#e07a5f', '#ffb3c6'];

    stage.innerHTML = `
      <div class="game-top">
        <span>Popped: <strong id="bal-count">0</strong> / 21</span>
        <button type="button" class="btn btn-soft btn-sm" id="bal-reset">Reset</button>
      </div>
      <div class="reason-box">
        <p class="hand-note" id="bal-reason">Tap any balloon to reveal one of 21 reasons you mean so much.</p>
      </div>
      <div class="balloon-grid" id="bal-grid">
        ${CONFIG.reasons21
          .map(
            (_, i) => `
              <button
                type="button"
                class="balloon"
                data-bal="${i}"
                style="--bal-color:${colors[i % colors.length]}"
                aria-label="Balloon ${i + 1}"
              >${i + 1}</button>
            `
          )
          .join('')}
      </div>
    `;

    const countEl = stage.querySelector('#bal-count');
    const reasonEl = stage.querySelector('#bal-reason');

    stage.querySelector('#bal-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bal]');
      if (!btn) return;
      const idx = Number(btn.dataset.bal);
      if (popped.has(idx)) {
        reasonEl.textContent = `#${idx + 1}: ${CONFIG.reasons21[idx]}`;
        return;
      }
      popped.add(idx);
      btn.classList.add('popped');
      btn.textContent = '✓';
      countEl.textContent = String(popped.size);
      reasonEl.textContent = `#${idx + 1}: ${CONFIG.reasons21[idx]}`;
      playTone('pop');

      if (popped.size === 21) {
        playTone('win');
        launchConfetti({ count: 100 });
        reasonEl.textContent = `All 21 popped! ${CONFIG.reasons21[20]}`;
      }
    });

    stage.querySelector('#bal-reset').addEventListener('click', renderBalloons);
  };

  const renderers = {
    memory: renderMemory,
    catch: renderCatch,
    quiz: renderQuiz,
    balloons: renderBalloons,
  };

  container.querySelectorAll('[data-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('[data-game]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderers[btn.dataset.game]();
    });
  });

  renderMemory();
}
