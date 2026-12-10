/* =========================================================
   Ahmad Allahverdiyev · New Year portfolio
   ========================================================= */
(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TZ_OFFSET_H = 3; // Türkiye (Bursa) is UTC+3 all year

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme) root.dataset.theme = savedTheme;
  $("#themeToggle").addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
  });

  /* ---------- Garland of lights ---------- */
  const garland = $("#garland");
  const bulbColors = ["#ef5a5a", "#3ccf91", "#f5c84c", "#5b8cff", "#ff7eb6"];
  function drawGarland() {
    const w = window.innerWidth;
    const sag = 9, spans = Math.max(3, Math.round(w / 220));
    const spanW = w / spans;
    let d = "M0 2";
    for (let i = 0; i < spans; i++) {
      const x0 = i * spanW, x1 = x0 + spanW;
      d += ` Q${x0 + spanW / 2} ${2 + sag * 2} ${x1} 2`;
    }
    let svg = `<path class="wire" d="${d}"/>`;
    // Small bulbs, evenly spaced along the whole wire (about one every 24px).
    const gapPx = 24;
    const total = Math.floor(w / gapPx);
    for (let n = 0; n < total; n++) {
      const x = (n + 0.5) * (w / total);
      const t = (x % spanW) / spanW;
      // point on the quadratic curve of this span
      const y = 2 + 2 * (1 - t) * t * sag * 2;
      const c = bulbColors[n % bulbColors.length];
      const delay = (-(n * 0.37) % 2.4).toFixed(2);
      // Outer group positions the bulb; inner group is animated (a CSS transform would override the attribute).
      svg += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="bulb" style="color:${c};animation-delay:${delay}s,${(-(n * .6) % 5).toFixed(2)}s">
                <rect class="cap" x="-2" y="0" width="4" height="3.5" rx="1"/>
                <ellipse class="glass" cx="0" cy="8" rx="3.4" ry="5" fill="currentColor"/>
                <ellipse cx="-1.1" cy="6.4" rx=".9" ry="1.7" fill="#fff" opacity=".55"/>
              </g></g>`;
    }
    garland.setAttribute("viewBox", `0 0 ${w} 64`);
    garland.innerHTML = svg;
  }
  drawGarland();

  /* ---------- Typing terminal ---------- */
  const phrases = [
    'echo "Merry Christmas!"',
    'echo "Happy New Year!"',
    'git commit -m "new year, new code"',
    'echo "Mutlu yıllar!"',
  ];
  const typed = $("#typed");
  if (reduceMotion) {
    typed.textContent = phrases[0];
  } else {
    let p = 0, i = 0, deleting = false;
    const tick = () => {
      const text = phrases[p];
      typed.textContent = text.slice(0, i);
      if (!deleting && i === text.length) { deleting = true; return setTimeout(tick, 2600); }
      if (deleting && i === 0) { deleting = false; p = (p + 1) % phrases.length; return setTimeout(tick, 400); }
      i += deleting ? -1 : 1;
      setTimeout(tick, deleting ? 28 : 70 + Math.random() * 60);
    };
    setTimeout(tick, 600);
  }

  /* ---------- Bursa clock ---------- */
  const localNow = () => new Date(Date.now() + TZ_OFFSET_H * 3600e3); // read with getUTC*
  const pad = (n) => String(n).padStart(2, "0");
  function updateTime() {
    const t = localNow();
    $("#localTime").textContent = `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
  }
  updateTime();
  setInterval(updateTime, 10000);

  /* ---------- 2026 wrapped: count-up numbers ---------- */
  const counters = document.querySelectorAll(".wr-stats [data-count]");
  if (!reduceMotion && "IntersectionObserver" in window) {
    const countIO = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        countIO.unobserve(en.target);
        const el = en.target, end = Number(el.dataset.count), start = performance.now();
        const step = (t) => {
          const k = Math.min(1, (t - start) / 1100);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = "0";
        requestAnimationFrame(step);
      }
    }, { threshold: 0.6 });
    counters.forEach((c) => countIO.observe(c));
  }

  /* ---------- New Year resolutions: tick them off (remembered in this browser) ---------- */
  const goalButtons = document.querySelectorAll("#goals button");
  const savedGoals = JSON.parse(localStorage.getItem("goals") || "[]");
  goalButtons.forEach((btn, i) => {
    if (savedGoals[i]) btn.setAttribute("aria-pressed", "true");
    btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(on));
      localStorage.setItem("goals", JSON.stringify([...goalButtons].map((b) => b.getAttribute("aria-pressed") === "true")));
      if (on && !reduceMotion) {
        const r = btn.querySelector(".box").getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 28);
      }
    });
  });

  /* ---------- Snow ---------- */
  const snow = $("#snow");
  const sctx = snow.getContext("2d");
  let flakes = [], snowing = !reduceMotion, W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    for (const c of [snow, fw]) {
      c.width = W * dpr; c.height = H * dpr;
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const count = Math.round(Math.min(160, (W * H) / 9000));
    flakes = Array.from({ length: count }, () => makeFlake(true));
  }
  function makeFlake(anywhere) {
    const r = Math.random() * 2.4 + 0.6;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -10,
      r,
      vy: r * 0.35 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      sway: Math.random() * 0.6 + 0.2,
      alpha: Math.random() * 0.5 + 0.35,
    };
  }
  let wind = 0, windTarget = 0;
  window.addEventListener("pointermove", (e) => { windTarget = (e.clientX / W - 0.5) * 1.2; });

  // Snowfall intensity drifts on its own: calm stretches, then a flurry, then calm again.
  let speed = 1, speedTarget = 1, nextShift = 0, gust = 0;
  function pickSnowSpeed(t) {
    const r = Math.random();
    speedTarget = r < 0.35 ? 0.35 + Math.random() * 0.35   // slow, floating
                : r < 0.75 ? 0.8 + Math.random() * 0.5      // normal
                : 1.8 + Math.random() * 1.2;                // flurry
    gust = speedTarget > 1.6 ? (Math.random() - 0.5) * 1.6 : 0; // flurries come with a sideways gust
    nextShift = t + 3000 + Math.random() * 4000;
  }

  function snowFrame(t) {
    sctx.clearRect(0, 0, W, H);
    if (snowing) {
      if (t > nextShift) pickSnowSpeed(t);
      speed += (speedTarget - speed) * 0.012; // ease, so changes feel natural
      wind += (windTarget + gust - wind) * 0.01;
      const light = root.dataset.theme === "light";
      for (const f of flakes) {
        f.y += f.vy * speed;
        f.x += Math.sin(t / 1400 + f.phase) * f.sway * 0.5 + wind * f.r * 0.3 * speed;
        if (f.y > H + 5) Object.assign(f, makeFlake(false));
        if (f.x > W + 5) f.x = -5; else if (f.x < -5) f.x = W + 5;
        sctx.beginPath();
        sctx.fillStyle = light ? `rgba(120,150,200,${f.alpha})` : `rgba(255,255,255,${f.alpha})`;
        sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        sctx.fill();
      }
    }
    requestAnimationFrame(snowFrame);
  }

  const snowBtn = $("#snowToggle");
  snowBtn.setAttribute("aria-pressed", String(snowing));
  snowBtn.addEventListener("click", () => {
    snowing = !snowing;
    snowBtn.setAttribute("aria-pressed", String(snowing));
  });

  /* ---------- Fireworks ---------- */
  const fw = $("#fireworks");
  const fctx = fw.getContext("2d");
  const particles = [];
  const rockets = [];
  const fwColors = ["#f5c84c", "#ef5a5a", "#3ccf91", "#8fd0ff", "#ff7eb6", "#ffffff"];

  function burst(x, y, count) {
    const color = fwColors[Math.floor(Math.random() * fwColors.length)];
    const color2 = fwColors[Math.floor(Math.random() * fwColors.length)];
    const n = count || 70 + Math.floor(Math.random() * 40);
    const power = count ? 0.45 : 1; // small bursts (ticked goals) stay close
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.1;
      const sp = (Math.random() * 4 + 1.5) * power;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: Math.random() * 0.012 + 0.009, color: i % 3 ? color : color2, size: Math.random() * 1.6 + 1 });
    }
  }
  function launch(x, y) {
    rockets.push({ x, y: H + 10, tx: x, ty: y, vy: -(Math.sqrt(2 * 0.12 * (H - y)) + 1) });
  }
  function randomBurst() {
    launch(W * (0.15 + Math.random() * 0.7), H * (0.15 + Math.random() * 0.35));
  }

  function fwFrame() {
    fctx.clearRect(0, 0, W, H);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy; r.vy += 0.12;
      fctx.fillStyle = "#ffe7a3";
      fctx.fillRect(r.x - 1, r.y, 2, 8);
      if (r.vy >= -0.5 || r.y <= r.ty) { burst(r.x, r.y); rockets.splice(i, 1); }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.045;
      p.x += p.vx; p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      fctx.globalAlpha = Math.max(0, p.life);
      fctx.fillStyle = p.color;
      fctx.beginPath();
      fctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fctx.fill();
    }
    fctx.globalAlpha = 1;
    requestAnimationFrame(fwFrame);
  }

  // Click anywhere (but not on links/buttons) for a firework
  document.addEventListener("click", (e) => {
    if (reduceMotion || e.target.closest("a, button, input, .copy")) return;
    burst(e.clientX, e.clientY);
  });
  $("#launch").addEventListener("click", () => {
    const shots = reduceMotion ? 1 : 7;
    for (let k = 0; k < shots; k++) setTimeout(randomBurst, k * 280);
  });

  /* ---------- Copy email ---------- */
  const toast = $("#toast");
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 2000);
  }
  $("#copyEmail").addEventListener("click", async (e) => {
    const email = e.currentTarget.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email copied ✓");
    } catch {
      showToast(email);
    }
  });

  /* ---------- Live GitHub numbers (falls back to the static values) ---------- */
  const USER = "axmedooo";
  fetch(`https://api.github.com/users/${USER}`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((u) => {
      $("#ghRepos").textContent = u.public_repos;
      $("#ghFollowers").textContent = u.followers;
      $("#ghSince").textContent = new Date(u.created_at).getFullYear();
    })
    .catch(() => {});
  fetch(`https://api.github.com/users/${USER}/repos?per_page=100`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((repos) => {
      const total = repos.reduce((s, r) => s + r.stargazers_count, 0);
      $("#ghStars").textContent = total;
      for (const card of document.querySelectorAll("[data-repo]")) {
        const repo = repos.find((r) => r.name.toLowerCase() === card.dataset.repo.toLowerCase());
        if (repo) card.querySelector(".stars b").textContent = repo.stargazers_count;
      }
    })
    .catch(() => {});

  /* ---------- Reveal on scroll ---------- */
  const revealables = document.querySelectorAll(".sec-head, .project, .studio, .gh-stats, .timeline li, .tool-group, .contact");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }, { threshold: 0.12 });
    revealables.forEach((el, i) => { el.classList.add("reveal"); el.style.transitionDelay = `${(i % 3) * 80}ms`; io.observe(el); });
  }

  /* ---------- Start ---------- */
  resize();
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(); drawGarland(); }, 150);
  });
  requestAnimationFrame(snowFrame);
  requestAnimationFrame(fwFrame);
})();
