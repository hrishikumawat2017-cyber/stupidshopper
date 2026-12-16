/**
 * js/lusion-fx.js
 * Lusion-inspired interactive WebGL fluid background, custom reticle cursor,
 * magnetic buttons, 3D specular card tilt, text scramble reveals, and page transitions.
 */

const REDUCED_MOTION = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches;

export function initLusionFX() {
  if (REDUCED_MOTION) return;

  initScrollProgressBar();
  initPreloaderAndTransitions();
  initFluidBackground();

  if (!IS_TOUCH) {
    initCustomCursor();
    initMagneticElements();
    initCardTiltAndGlare();
  }

  // Run kinetic reveals on next frame after dynamic DOM hydration
  requestAnimationFrame(() => {
    initKineticReveals();
    initTitleScramble();
  });
}

/* ════════════════════════════════════════════════════════════════
   1. SCROLL PROGRESS RAIL
   ════════════════════════════════════════════════════════════════ */
function initScrollProgressBar() {
  if (document.getElementById('lusion-scroll-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'lusion-scroll-bar';
  bar.className = 'lusion-scroll-bar';
  document.body.appendChild(bar);

  const update = () => {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    bar.style.transform = `scaleX(${pct / 100})`;
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ════════════════════════════════════════════════════════════════
   2. CINEMATIC PRELOADER + PAGE WIPE TRANSITIONS
   ════════════════════════════════════════════════════════════════ */
function initPreloaderAndTransitions() {
  const curtain = document.createElement('div');
  curtain.id = 'lusion-curtain';
  curtain.className = 'lusion-curtain';
  curtain.innerHTML = `
    <div class="lusion-curtain-inner">
      <img src="Images/zero-kills-avatar.jpg" alt="Zero kills" class="lusion-curtain-avatar" />
      <div class="lusion-curtain-tag">ZERO KILLS // @KAMBAKHT1</div>
      <div class="lusion-curtain-num" id="lusion-loader-num">00%</div>
      <div class="lusion-curtain-line"><span id="lusion-loader-fill"></span></div>
    </div>
  `;
  document.body.appendChild(curtain);

  const seenIntro = sessionStorage.getItem('zk_lusion_intro_seen');
  const numEl = document.getElementById('lusion-loader-num');
  const fillEl = document.getElementById('lusion-loader-fill');

  if (!seenIntro) {
    sessionStorage.setItem('zk_lusion_intro_seen', '1');
    curtain.classList.add('active');
    let progress = 0;
    const step = () => {
      progress = Math.min(100, progress + Math.floor(Math.random() * 14 + 8));
      if (numEl) numEl.textContent = `${String(progress).padStart(2, '0')}%`;
      if (fillEl) fillEl.style.width = `${progress}%`;
      if (progress < 100) {
        setTimeout(step, 40);
      } else {
        setTimeout(() => {
          curtain.classList.add('reveal-out');
          setTimeout(() => curtain.classList.remove('active', 'reveal-out'), 520);
        }, 140);
      }
    };
    step();
  }

  // Smooth wipe on internal .html navigation
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('http') ||
      href.startsWith('mailto:') ||
      link.target === '_blank' ||
      e.metaKey ||
      e.ctrlKey
    ) {
      return;
    }
    e.preventDefault();
    if (numEl) numEl.textContent = 'LOADING';
    if (fillEl) fillEl.style.width = '100%';
    curtain.classList.add('active', 'wipe-in');
    setTimeout(() => {
      window.location.href = href;
    }, 240);
  });
}

/* ════════════════════════════════════════════════════════════════
   3. CUSTOM TACTICAL RETICLE CURSOR
   ════════════════════════════════════════════════════════════════ */
function initCustomCursor() {
  if (document.getElementById('lusion-cursor')) return;
  document.documentElement.classList.add('lusion-cursor-enabled');

  const cursor = document.createElement('div');
  cursor.id = 'lusion-cursor';
  cursor.className = 'lusion-cursor';
  cursor.innerHTML = `
    <div class="lusion-cursor-ring"><span class="lusion-cursor-label" id="lusion-cursor-label"></span></div>
    <div class="lusion-cursor-dot"></div>
  `;
  document.body.appendChild(cursor);

  const ring = cursor.querySelector('.lusion-cursor-ring');
  const dot = cursor.querySelector('.lusion-cursor-dot');
  const labelEl = document.getElementById('lusion-cursor-label');

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = mx;
  let ry = my;

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    cursor.classList.add('visible');
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

    const target = e.target.closest('a, button, .skin-card, .store-card, .portal-card, .copy-chip');
    if (target) {
      cursor.classList.add('hovering');
      if (target.classList.contains('skin-card')) {
        labelEl.textContent = 'INSPECT';
      } else if (target.classList.contains('store-card')) {
        labelEl.textContent = 'GEAR';
      } else if (target.classList.contains('copy-chip')) {
        labelEl.textContent = 'COPY';
      } else {
        labelEl.textContent = '';
      }
    } else {
      cursor.classList.remove('hovering');
      labelEl.textContent = '';
    }
  });

  window.addEventListener('pointerdown', () => cursor.classList.add('clicking'));
  window.addEventListener('pointerup', () => cursor.classList.remove('clicking'));
  document.addEventListener('mouseleave', () => cursor.classList.remove('visible'));

  const tick = () => {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}

/* ════════════════════════════════════════════════════════════════
   4. MAGNETIC PHYSICS ON INTERACTIVE CONTROLS
   ════════════════════════════════════════════════════════════════ */
function initMagneticElements() {
  const attach = (el) => {
    if (el._lusionMag) return;
    el._lusionMag = true;
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      el.style.transform = `translate3d(${dx * 6}px, ${dy * 5}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  };

  document.querySelectorAll('.btn, .nav-cta, .copy-chip').forEach(attach);
}

/* ════════════════════════════════════════════════════════════════
   5. 3D PERSPECTIVE TILT & SPECULAR GLARE ON CARDS
   ════════════════════════════════════════════════════════════════ */
function initCardTiltAndGlare() {
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.portal-card, .skin-card, .store-card, .hud-card, .stat-tile');
    document.querySelectorAll('.lusion-tilted').forEach((other) => {
      if (other !== card) {
        other.classList.remove('lusion-tilted');
        other.style.transform = '';
      }
    });
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 9;
    const rotX = (0.5 - py) * 9;

    card.classList.add('lusion-tilted');
    card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
  });

  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest('.lusion-tilted');
    if (card && !card.contains(e.relatedTarget)) {
      card.classList.remove('lusion-tilted');
      card.style.transform = '';
    }
  });
}

/* ════════════════════════════════════════════════════════════════
   6. KINETIC SCROLL REVEALS & TACTICAL TEXT SCRAMBLE
   ════════════════════════════════════════════════════════════════ */
function initKineticReveals() {
  const targets = document.querySelectorAll('.section-header, .portal-card, .skin-card, .store-card, .stat-tile, .panel, .subscribe-box');
  if (!targets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('lusion-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  targets.forEach((el, idx) => {
    el.classList.add('lusion-reveal');
    el.style.transitionDelay = `${Math.min((idx % 4) * 55, 220)}ms`;
    observer.observe(el);
  });
}

function initTitleScramble() {
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%';
  const titles = document.querySelectorAll('.hero-title, .page-title, .section-title');

  const scramble = (el) => {
    if (el.dataset.scrambled) return;
    el.dataset.scrambled = '1';
    const textNodes = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walk.nextNode())) {
      if (n.textContent.trim()) textNodes.push({ node: n, orig: n.textContent });
    }
    let frame = 0;
    const total = 14;
    const run = () => {
      frame++;
      const ratio = frame / total;
      textNodes.forEach(({ node, orig }) => {
        const lockCount = Math.floor(orig.length * ratio);
        let out = '';
        for (let i = 0; i < orig.length; i++) {
          const ch = orig[i];
          if (i < lockCount || /\s/.test(ch)) {
            out += ch;
          } else {
            out += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
        }
        node.textContent = out;
      });
      if (frame < total) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  };

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          scramble(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 }
  );
  titles.forEach((t) => obs.observe(t));
}

/* ════════════════════════════════════════════════════════════════
   7. REAL-TIME WEBGL FLUID SIMULATION (+ 2D CANVAS FALLBACK)
   ════════════════════════════════════════════════════════════════ */
function initFluidBackground() {
  const canvas = document.createElement('canvas');
  canvas.id = 'lusion-webgl-canvas';
  canvas.className = 'lusion-webgl-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const startedWebGL = tryWebGLFluid(canvas);
  if (!startedWebGL) {
    runCanvasRibbonFallback(canvas);
  }
}

function tryWebGLFluid(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' })
    || canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return false;

  const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const halfFloat = isWebGL2
    ? gl.getExtension('EXT_color_buffer_float') && gl.HALF_FLOAT
    : gl.getExtension('OES_texture_half_float')?.HALF_FLOAT_OES;

  if (!halfFloat) return false;
  if (isWebGL2) gl.getExtension('OES_texture_float_linear');
  else gl.getExtension('OES_texture_half_float_linear');

  const internalFormat = isWebGL2 ? gl.RGBA16F : gl.RGBA;
  const format = gl.RGBA;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    return s;
  };

  const makeProg = (vsSrc, fsSrc) => {
    const p = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const uniforms = {};
    const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(p, i).name;
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { program: p, uniforms };
  };

  const baseVS = `
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;
    void main() {
      vUv = aPosition * 0.5 + 0.5;
      vL = vUv - vec2(texelSize.x, 0.0);
      vR = vUv + vec2(texelSize.x, 0.0);
      vT = vUv + vec2(0.0, texelSize.y);
      vB = vUv - vec2(0.0, texelSize.y);
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const splatFS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;
    void main() {
      vec2 p = vUv - point;
      p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / radius) * color;
      vec3 base = texture2D(uTarget, vUv).xyz;
      gl_FragColor = vec4(base + splat, 1.0);
    }
  `;

  const advectFS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform float dt;
    uniform float dissipation;
    void main() {
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
      vec3 result = dissipation * texture2D(uSource, coord).xyz;
      gl_FragColor = vec4(result, 1.0);
    }
  `;

  const curlFS = `
    precision mediump float;
    varying vec2 vUv, vL, vR, vT, vB;
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      float vorticity = R - L - T + B;
      gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
  `;

  const vorticityFS = `
    precision highp float;
    varying vec2 vUv, vL, vR, vT, vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float curl;
    uniform float dt;
    void main() {
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      force /= length(force) + 0.0001;
      force *= curl * C;
      force.y *= -1.0;
      vec2 vel = texture2D(uVelocity, vUv).xy + force * dt;
      gl_FragColor = vec4(vel, 0.0, 1.0);
    }
  `;

  const divFS = `
    precision mediump float;
    varying vec2 vUv, vL, vR, vT, vB;
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      float div = 0.5 * (R - L + T - B);
      gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
  `;

  const pressureFS = `
    precision mediump float;
    varying vec2 vUv, vL, vR, vT, vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    void main() {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float div = texture2D(uDivergence, vUv).x;
      float p = (L + R + B + T - div) * 0.25;
      gl_FragColor = vec4(p, 0.0, 0.0, 1.0);
    }
  `;

  const gradFS = `
    precision mediump float;
    varying vec2 vUv, vL, vR, vT, vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 vel = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
      gl_FragColor = vec4(vel, 0.0, 1.0);
    }
  `;

  const displayFS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    void main() {
      vec3 c = texture2D(uTexture, vUv).rgb;
      float lum = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * 0.72, clamp(lum * 0.9, 0.0, 0.78));
    }
  `;

  const splatProg = makeProg(baseVS, splatFS);
  const advectProg = makeProg(baseVS, advectFS);
  const curlProg = makeProg(baseVS, curlFS);
  const vortProg = makeProg(baseVS, vorticityFS);
  const divProg = makeProg(baseVS, divFS);
  const pressProg = makeProg(baseVS, pressureFS);
  const gradProg = makeProg(baseVS, gradFS);
  const dispProg = makeProg(baseVS, displayFS);

  if (!splatProg || !advectProg || !curlProg || !vortProg || !divProg || !pressProg || !gradProg || !dispProg) {
    return false;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);

  const createFBO = (w, h) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, halfFloat, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
    return {
      tex,
      fbo,
      w,
      h,
      attach(unit) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        return unit;
      },
    };
  };

  const createDoubleFBO = (w, h) => {
    const a = createFBO(w, h);
    const b = createFBO(w, h);
    if (!a || !b) return null;
    return {
      w,
      h,
      read: a,
      write: b,
      swap() {
        const t = this.read;
        this.read = this.write;
        this.write = t;
      },
    };
  };

  const simW = 128;
  const simH = 128;
  const dyeW = 512;
  const dyeH = 512;

  const velocity = createDoubleFBO(simW, simH);
  const dye = createDoubleFBO(dyeW, dyeH);
  const divergence = createFBO(simW, simH);
  const curl = createFBO(simW, simH);
  const pressure = createDoubleFBO(simW, simH);
  if (!velocity || !dye || !divergence || !curl || !pressure) return false;

  const blit = (target) => {
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.w, target.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  };
  resize();
  window.addEventListener('resize', resize);

  const palette = [
    [0.96, 0.58, 0.09], // CS2 Amber
    [0.18, 0.74, 0.97], // CT Cyan
    [0.93, 0.25, 0.25], // T Crimson
  ];
  let colorIdx = 0;

  const splat = (x, y, dx, dy, color) => {
    gl.useProgram(splatProg.program);
    gl.uniform1i(splatProg.uniforms.uTarget, velocity.read.attach(0));
    gl.uniform1f(splatProg.uniforms.aspectRatio, canvas.width / Math.max(1, canvas.height));
    gl.uniform2f(splatProg.uniforms.point, x, y);
    gl.uniform3f(splatProg.uniforms.color, dx, dy, 0);
    gl.uniform1f(splatProg.uniforms.radius, 0.0022);
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(splatProg.uniforms.uTarget, dye.read.attach(0));
    gl.uniform3f(splatProg.uniforms.color, color[0], color[1], color[2]);
    gl.uniform1f(splatProg.uniforms.radius, 0.0032);
    blit(dye.write);
    dye.swap();
  };

  let lastX = 0.5;
  let lastY = 0.5;
  let hasMoved = false;

  window.addEventListener(
    'pointermove',
    (e) => {
      const x = e.clientX / window.innerWidth;
      const y = 1 - e.clientY / window.innerHeight;
      if (!hasMoved) {
        lastX = x;
        lastY = y;
        hasMoved = true;
      }
      const dx = (x - lastX) * 650;
      const dy = (y - lastY) * 650;
      lastX = x;
      lastY = y;
      if (Math.hypot(dx, dy) > 0.2) {
        const col = palette[Math.floor((colorIdx += 0.04)) % palette.length];
        splat(x, y, dx, dy, [col[0] * 0.45, col[1] * 0.45, col[2] * 0.45]);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'pointerdown',
    (e) => {
      const x = e.clientX / window.innerWidth;
      const y = 1 - e.clientY / window.innerHeight;
      const col = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        splat(x, y, Math.cos(a) * 180, Math.sin(a) * 180, [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7]);
      }
    },
    { passive: true }
  );

  // Bomb & faction shockwave bursts
  window.addEventListener('zk-bomb-event', (e) => {
    const kind = e.detail?.type;
    const burstCol =
      kind === 'defuse' ? [0.08, 0.85, 1.0] : kind === 'explode' ? [1.0, 0.2, 0.1] : [1.0, 0.65, 0.08];
    const rays = kind === 'explode' ? 12 : 7;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      splat(0.5, 0.5, Math.cos(a) * 340, Math.sin(a) * 340, burstCol);
    }
  });

  // Initial ambient swirl on load
  splat(0.25, 0.65, 110, -40, [0.85, 0.48, 0.08]);
  splat(0.75, 0.45, -110, 50, [0.16, 0.65, 0.9]);

  let lastTime = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.016, (now - lastTime) / 1000);
    lastTime = now;

    // Gentle ambient drift
    const t = now * 0.0007;
    if (Math.random() < 0.06) {
      const c = palette[Math.floor(now * 0.001) % palette.length];
      splat(
        0.5 + Math.cos(t) * 0.3,
        0.5 + Math.sin(t * 1.3) * 0.25,
        Math.sin(t * 2) * 35,
        Math.cos(t * 1.7) * 35,
        [c[0] * 0.14, c[1] * 0.14, c[2] * 0.14]
      );
    }

    gl.useProgram(curlProg.program);
    gl.uniform2f(curlProg.uniforms.texelSize, 1 / simW, 1 / simH);
    gl.uniform1i(curlProg.uniforms.uVelocity, velocity.read.attach(0));
    blit(curl);

    gl.useProgram(vortProg.program);
    gl.uniform2f(vortProg.uniforms.texelSize, 1 / simW, 1 / simH);
    gl.uniform1i(vortProg.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(vortProg.uniforms.uCurl, curl.attach(1));
    gl.uniform1f(vortProg.uniforms.curl, 24);
    gl.uniform1f(vortProg.uniforms.dt, dt);
    blit(velocity.write);
    velocity.swap();

    gl.useProgram(divProg.program);
    gl.uniform2f(divProg.uniforms.texelSize, 1 / simW, 1 / simH);
    gl.uniform1i(divProg.uniforms.uVelocity, velocity.read.attach(0));
    blit(divergence);

    gl.useProgram(pressProg.program);
    gl.uniform2f(pressProg.uniforms.texelSize, 1 / simW, 1 / simH);
    gl.uniform1i(pressProg.uniforms.uDivergence, divergence.attach(0));
    for (let i = 0; i < 14; i++) {
      gl.uniform1i(pressProg.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    gl.useProgram(gradProg.program);
    gl.uniform2f(gradProg.uniforms.texelSize, 1 / simW, 1 / simH);
    gl.uniform1i(gradProg.uniforms.uPressure, pressure.read.attach(0));
    gl.uniform1i(gradProg.uniforms.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    gl.useProgram(advectProg.program);
    gl.uniform2f(advectProg.uniforms.texelSize, 1 / simW, 1 / simH);
    gl.uniform1i(advectProg.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectProg.uniforms.uSource, velocity.read.attach(0));
    gl.uniform1f(advectProg.uniforms.dt, dt);
    gl.uniform1f(advectProg.uniforms.dissipation, 0.98);
    blit(velocity.write);
    velocity.swap();

    gl.uniform2f(advectProg.uniforms.texelSize, 1 / dyeW, 1 / dyeH);
    gl.uniform1i(advectProg.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectProg.uniforms.uSource, dye.read.attach(1));
    gl.uniform1f(advectProg.uniforms.dissipation, 0.968);
    blit(dye.write);
    dye.swap();

    gl.useProgram(dispProg.program);
    gl.uniform1i(dispProg.uniforms.uTexture, dye.read.attach(0));
    blit(null);

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return true;
}

/* Fallback 2D Luminous Ribbon Field if WebGL float FBOs are unsupported */
function runCanvasRibbonFallback(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const blobs = [];
  window.addEventListener(
    'pointermove',
    (e) => {
      blobs.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        r: 75,
        life: 1,
        color: Math.random() > 0.45 ? '245,166,35' : '56,189,248',
      });
      if (blobs.length > 36) blobs.shift();
    },
    { passive: true }
  );

  const render = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = blobs.length - 1; i >= 0; i--) {
      const b = blobs[i];
      b.x += b.vx;
      b.y += b.vy;
      b.r += 0.9;
      b.life -= 0.025;
      if (b.life <= 0) {
        blobs.splice(i, 1);
        continue;
      }
      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      grad.addColorStop(0, `rgba(${b.color}, ${b.life * 0.24})`);
      grad.addColorStop(1, `rgba(${b.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(render);
  };
  render();
}
