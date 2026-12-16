/**
 * js/c4-bomb.js
 * Interactive CS2 C4 Bomb Mini-Game with Press-and-Hold Plant/Defuse Gestures,
 * 7355608 Keypad Entry, Wire-Cut Gesture, and Optional Web Audio C4 Beeps.
 */

export function initC4BombWidget(containerId, onFeedback) {
  const host = document.getElementById(containerId);
  if (!host) return;

  const TARGET_CODE = '7355608';
  let state = 'idle'; // idle | planting | armed | defusing | exploded | defused
  let enteredCode = '';
  let timeLeft = 40.0;
  let hasDefuseKit = true;
  let soundOn = true;
  let safeWire = 'cyan';
  let timerRaf = null;
  let lastTick = 0;
  let lastBeepAt = 0;
  let holdInterval = null;
  let holdProgress = 0;
  let audioCtx = null;

  const playTone = (freq = 2150, duration = 0.08, vol = 0.08, type = 'square') => {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Audio blocked or unsupported
    }
  };

  const emitBurst = (type) => {
    window.dispatchEvent(new CustomEvent('zk-bomb-event', { detail: { type } }));
  };

  const render = () => {
    const ledClass =
      state === 'armed' || state === 'defusing'
        ? 'c4-led blinking'
        : state === 'exploded'
        ? 'c4-led exploded'
        : state === 'defused'
        ? 'c4-led defused'
        : 'c4-led';

    const displayText =
      state === 'idle'
        ? (enteredCode || '_______').padEnd(7, '_')
        : state === 'planting'
        ? TARGET_CODE.slice(0, Math.max(1, Math.floor((holdProgress / 100) * 7))).padEnd(7, '_')
        : state === 'exploded'
        ? '00.00!!'
        : state === 'defused'
        ? 'DEFUSED'
        : `${timeLeft.toFixed(2)}s`;

    host.innerHTML = `
      <div class="c4-device ${state === 'exploded' ? 'c4-shake' : ''}">
        <div class="c4-top-bar">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span class="${ledClass}"></span>
            <span class="mono" style="font-size:0.74rem; letter-spacing:0.08em;">C4 EXPLOSIVE // B-SITE</span>
          </div>
          <div style="display:flex; gap:0.4rem;">
            <button type="button" id="c4-kit-toggle" class="fn-mini-pill ${hasDefuseKit ? 'active-cyan' : ''}">
              ${hasDefuseKit ? 'Kit: ON (2.5s)' : 'Kit: OFF (5s)'}
            </button>
            <button type="button" id="c4-sound-toggle" class="fn-mini-pill ${soundOn ? 'active-amber' : ''}">
              ${soundOn ? 'SFX: ON' : 'SFX: MUTE'}
            </button>
          </div>
        </div>

        <div class="c4-screen">
          <div class="c4-screen-sub">
            ${
              state === 'idle'
                ? 'HOLD PLANT OR ENTER 7355608'
                : state === 'planting'
                ? 'ARMING DETONATOR...'
                : state === 'armed'
                ? 'BOMB HAS BEEN PLANTED!'
                : state === 'defusing'
                ? 'HOLDING TO DEFUSE...'
                : state === 'defused'
                ? 'COUNTER-TERRORISTS WIN!'
                : 'TERRORISTS WIN! KABOOM!'
            }
          </div>
          <div class="c4-digits">${displayText}</div>
          <div class="c4-progress-track">
            <div class="c4-progress-fill ${state === 'defusing' ? 'cyan' : ''}" style="width:${holdProgress}%"></div>
          </div>
        </div>

        ${
          state === 'idle' || state === 'planting'
            ? `
          <div class="c4-keypad">
            ${['1','2','3','4','5','6','7','8','9','*','0','#']
              .map((k) => `<button type="button" class="c4-key" data-key="${k}">${k}</button>`)
              .join('')}
          </div>
          <button type="button" id="c4-hold-plant" class="btn fn-btn fn-btn-red" style="width:100%;">
            HOLD TO PLANT C4 (1.2s)
          </button>
        `
            : state === 'armed' || state === 'defusing'
            ? `
          <div class="c4-wires">
            <span class="mono" style="font-size:0.72rem; color:var(--text-secondary);">RISKY CUT GESTURE (SPARK = ${safeWire.toUpperCase()}?):</span>
            <div class="c4-wire-row">
              <button type="button" class="c4-wire wire-red" data-wire="red">CUT RED</button>
              <button type="button" class="c4-wire wire-cyan" data-wire="cyan">CUT CYAN</button>
              <button type="button" class="c4-wire wire-amber" data-wire="amber">CUT GOLD</button>
            </div>
          </div>
          <button type="button" id="c4-hold-defuse" class="btn fn-btn fn-btn-cyan" style="width:100%;">
            HOLD TO DEFUSE (${hasDefuseKit ? '2.5s' : '5.0s'})
          </button>
        `
            : `
          <button type="button" id="c4-reset-btn" class="btn fn-btn fn-btn-gold" style="width:100%;">
            PLAY NEXT ROUND
          </button>
        `
        }
      </div>
    `;

    wireEvents();
  };

  const startArmed = () => {
    cancelAnimationFrame(timerRaf);
    state = 'armed';
    timeLeft = 40.0;
    holdProgress = 0;
    safeWire = ['red', 'cyan', 'amber'][Math.floor(Math.random() * 3)];
    lastTick = performance.now();
    lastBeepAt = 0;
    playTone(1800, 0.14, 0.12);
    emitBurst('plant');
    if (onFeedback) onFeedback('Bomb has been planted! 40s until detonation!');
    render();

    const tick = (now) => {
      if (state !== 'armed' && state !== 'defusing') return;
      const dt = (now - lastTick) / 1000;
      lastTick = now;
      timeLeft = Math.max(0, timeLeft - dt);

      const digitsEl = host.querySelector('.c4-digits');
      if (digitsEl) digitsEl.textContent = `${timeLeft.toFixed(2)}s`;

      // Authentic accelerating beep cadence
      const intervalMs = timeLeft > 15 ? 950 : timeLeft > 5 ? 420 : 170;
      if (now - lastBeepAt >= intervalMs) {
        lastBeepAt = now;
        playTone(timeLeft < 5 ? 2650 : 2200, 0.06, 0.08);
      }

      if (timeLeft <= 0) {
        clearInterval(holdInterval);
        state = 'exploded';
        holdProgress = 100;
        playTone(110, 0.65, 0.2, 'sawtooth');
        emitBurst('explode');
        if (onFeedback) onFeedback('BOOM! Terrorists win the round!');
        render();
        return;
      }

      timerRaf = requestAnimationFrame(tick);
    };
    timerRaf = requestAnimationFrame(tick);
  };

  const completeDefuse = () => {
    clearInterval(holdInterval);
    cancelAnimationFrame(timerRaf);
    state = 'defused';
    holdProgress = 100;
    playTone(920, 0.12, 0.1, 'triangle');
    setTimeout(() => playTone(1380, 0.18, 0.1, 'triangle'), 110);
    emitBurst('defuse');
    if (onFeedback) onFeedback('Bomb has been defused! Counter-Terrorists win!');
    render();
  };

  const wireEvents = () => {
    document.getElementById('c4-kit-toggle')?.addEventListener('click', () => {
      hasDefuseKit = !hasDefuseKit;
      render();
    });

    document.getElementById('c4-sound-toggle')?.addEventListener('click', () => {
      soundOn = !soundOn;
      render();
    });

    host.querySelectorAll('.c4-key').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.key;
        playTone(1450 + Number(k || 0) * 40, 0.04, 0.05);
        if (k === '*' || k === '#') {
          enteredCode = '';
        } else if (enteredCode.length < 7) {
          enteredCode += k;
        }
        if (enteredCode === TARGET_CODE) {
          startArmed();
          return;
        }
        if (enteredCode.length === 7 && enteredCode !== TARGET_CODE) {
          enteredCode = '';
          if (onFeedback) onFeedback('Wrong C4 code! Use 7355608 or hold Plant.');
        }
        render();
      });
    });

    const plantBtn = document.getElementById('c4-hold-plant');
    if (plantBtn) {
      const startHold = (e) => {
        e.preventDefault();
        if (state !== 'idle') return;
        state = 'planting';
        holdProgress = 0;
        clearInterval(holdInterval);
        holdInterval = setInterval(() => {
          holdProgress += 5;
          const fill = host.querySelector('.c4-progress-fill');
          const digits = host.querySelector('.c4-digits');
          if (fill) fill.style.width = `${Math.min(100, holdProgress)}%`;
          if (digits) {
            digits.textContent = TARGET_CODE.slice(0, Math.max(1, Math.floor((holdProgress / 100) * 7))).padEnd(7, '_');
          }
          if (holdProgress % 15 === 0) playTone(1600 + holdProgress * 5, 0.035, 0.05);
          if (holdProgress >= 100) {
            clearInterval(holdInterval);
            startArmed();
          }
        }, 55);
      };
      const cancelHold = () => {
        if (state === 'planting') {
          clearInterval(holdInterval);
          state = 'idle';
          holdProgress = 0;
          render();
        }
      };
      plantBtn.addEventListener('pointerdown', startHold);
      window.addEventListener('pointerup', cancelHold, { once: true });
      plantBtn.addEventListener('pointerleave', cancelHold);
    }

    const defuseBtn = document.getElementById('c4-hold-defuse');
    if (defuseBtn) {
      const durationMs = hasDefuseKit ? 2500 : 5000;
      const stepMs = 50;
      const inc = (stepMs / durationMs) * 100;

      const startDefuse = (e) => {
        e.preventDefault();
        if (state !== 'armed') return;
        state = 'defusing';
        holdProgress = 0;
        playTone(760, 0.08, 0.08);
        clearInterval(holdInterval);
        holdInterval = setInterval(() => {
          holdProgress += inc;
          const fill = host.querySelector('.c4-progress-fill');
          if (fill) {
            fill.classList.add('cyan');
            fill.style.width = `${Math.min(100, holdProgress)}%`;
          }
          if (holdProgress >= 100) {
            completeDefuse();
          }
        }, stepMs);
      };
      const cancelDefuse = () => {
        if (state === 'defusing') {
          clearInterval(holdInterval);
          state = 'armed';
          holdProgress = 0;
          const fill = host.querySelector('.c4-progress-fill');
          if (fill) fill.style.width = '0%';
        }
      };
      defuseBtn.addEventListener('pointerdown', startDefuse);
      window.addEventListener('pointerup', cancelDefuse, { once: true });
      defuseBtn.addEventListener('pointerleave', cancelDefuse);
    }

    host.querySelectorAll('.c4-wire').forEach((wireBtn) => {
      wireBtn.addEventListener('click', () => {
        if (state !== 'armed' && state !== 'defusing') return;
        if (wireBtn.dataset.wire === safeWire) {
          completeDefuse();
        } else {
          timeLeft = Math.max(0.5, timeLeft - 5);
          playTone(300, 0.16, 0.14, 'sawtooth');
          wireBtn.disabled = true;
          wireBtn.style.opacity = '0.35';
          if (onFeedback) onFeedback('Wrong wire! -5.0s penalty!');
        }
      });
    });

    document.getElementById('c4-reset-btn')?.addEventListener('click', () => {
      cancelAnimationFrame(timerRaf);
      clearInterval(holdInterval);
      state = 'idle';
      enteredCode = '';
      timeLeft = 40.0;
      holdProgress = 0;
      render();
    });
  };

  render();
}
