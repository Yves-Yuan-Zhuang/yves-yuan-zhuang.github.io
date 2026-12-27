// The picture on the first screen is drawn here: rain, a mountain made of the
// same lines, the sea, and a lamp that moves to whatever you point at.
// Scrolling lets the light set and carries the sea into the page below.
// A hand drawn across it parts the lines. Somewhere in the rain there are wild
// geese, never twice in the same place, and at one place in the sea, a whale.
(() => {
  const el = (id) => document.getElementById(id);

  if (el('rain')) {
    let seed = 41;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
    const ridge = (x) => 560 - 170 * bell(x, 210, 130) - 290 * bell(x, 590, 170)
      - 120 * bell(x, 400, 90) - 150 * bell(x, 850, 90) + 7 * Math.sin(x / 11) + 5 * Math.sin(x / 5.3);
    const n = (v) => v.toFixed(1);
    const line = (a, b, c, d) => `M${n(a)} ${n(b)}L${n(c)} ${n(d)}`;

    const lines = [];
    const drops = [], slopes = [], swell = [];
    for (let x = 2; x < 900; x += 4.2) {
      const top = ridge(x) + rnd() * 10, lean = (rnd() - 0.5) * 2.4;
      let y = -rnd() * 60;
      while (y < top - 14) {
        const end = Math.min(top - 8, y + 50 + rnd() * 190);
        drops.push([x, y, x + lean, end]);
        y = end + 6 + rnd() * 34;
      }
      const base = 690 + rnd() * 5;
      slopes.push([x, top, x + lean, base]);
      lines.push([x, lean, base]);
    }
    for (let y = 706; y < 860; y += 7) {
      let x = -rnd() * 80;
      while (x < 900) {
        const end = x + 60 + rnd() * 260;
        const y2 = y + (rnd() - 0.5) * 2;
        swell.push([x, y, end, y2, rnd() < 0.09]);
        x = end + 8 + rnd() * 50;
      }
    }

    // The hand on the picture, and the clearing a goose keeps around itself.
    const SHORE = 698;
    const hand = { x: 0, y: 0, toX: 0, toY: 0, press: 0, pressTo: 0, sway: 0, speed: 0 };
    const goose = { x: 0, y: 0, show: 0, showTo: 0, born: 0, walked: 0, next: 70, beat: 0 };
    const whale = { x: 0, y: 0, size: 1, show: 0, showTo: 0, until: 0, beat: 0 };
    // How far something at distance d must move to leave a gap of half-width w.
    const open = (d, w) => (d < 0 ? -1 : 1) * (Math.sqrt(d * d + w * w) - Math.abs(d)) * Math.exp(-((d / (w * 2.6 + 1)) ** 2));
    const aside = (x, y) => {                         // rain and mountain give way sideways
      let dx = 0;
      if (hand.press > 0.01) {
        const u = x - hand.x, k = Math.exp(-((u / 74) ** 2) - ((y - hand.y) / 120) ** 2);
        dx += k * (hand.press * 0.6 * u + hand.sway);
      }
      if (goose.show > 0.01) dx += open(x - goose.x, goose.show * 60 * Math.exp(-(((y - goose.y) / 52) ** 4)));
      return dx;
    };
    const apart = (x, y) => {                         // the sea gives way up and down
      if (hand.press < 0.01) return 0;
      const v = y - hand.y;
      return hand.press * 0.55 * v * Math.exp(-(((x - hand.x) / 90) ** 2) - (v / 46) ** 2);
    };
    const upright = (x1, y1, x2, y2) => {
      const near = (hand.press > 0.01 && Math.abs(x1 - hand.x) < 190) || (goose.show > 0.01 && Math.abs(x1 - goose.x) < 190);
      if (!near) return line(x1, y1, x2, y2);
      const steps = Math.max(1, Math.ceil((y2 - y1) / 11));
      let d = '';
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
        d += `${i ? 'L' : 'M'}${n(x + aside(x, y))} ${n(y)}`;
      }
      return d;
    };
    const level = (x1, y1, x2, y2) => {
      if (hand.press < 0.01 || Math.abs(y1 - hand.y) > 130 || x2 < hand.x - 220 || x1 > hand.x + 220) return line(x1, y1, x2, y2);
      const steps = Math.max(1, Math.ceil((x2 - x1) / 14));
      let d = '';
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
        d += `${i ? 'L' : 'M'}${n(x)} ${n(y + apart(x, y))}`;
      }
      return d;
    };
    let calm = false;
    const scene = () => {
      const quiet = hand.press < 0.01 && goose.show < 0.01;
      if (quiet && calm) return;
      calm = quiet;
      el('rain').setAttribute('d', drops.map((l) => upright(...l)).join(''));
      el('hill').setAttribute('d', slopes.map((l) => upright(...l)).join(''));
      let sea = '', foam = '';
      for (const [a, b, c, d, white] of swell) if (white) foam += level(a, b, c, d); else sea += level(a, b, c, d);
      el('sea').setAttribute('d', sea);
      el('foam').setAttribute('d', foam);
    };

    const light = (X) => {
      let glow = '';
      for (const [x, lean, base] of lines) {
        const k = Math.abs(x - X) / 58;
        const y = 690 - 96 * Math.sqrt(1 - k * k || 0) + 78 * p;
        if (k < 1 && y < 687) glow += upright(x, y, x + lean, base);
      }
      for (const [y, w] of [[713, 40], [727, 27], [741, 31], [762, 16], [790, 9]]) glow += level(X - w * (1 + p), y, X + w * (1 + p), y);
      if (p > 0.02) for (const [y, w] of [[776, 34], [804, 40], [818, 24], [832, 36], [846, 30]]) glow += level(X - w * p, y, X + w * p, y);
      el('glow').setAttribute('d', glow);
      el('lamp').setAttribute('d', `M${n(X - 11)} 636H${n(X + 11)}V668H${n(X - 11)}Z`);
    };

    let at = 470, to = 470, moving = false;
    let p = 0, goal = 0;                              // how far the light has set
    let press = 0, pressTo = 0, px = 0, py = 0;       // a hand on the water
    let rows = [], depth = 1;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pinned = matchMedia('(min-width:901px) and (min-height:680px)');
    const top = el('top'), tide = el('tide'), picture = top.querySelector('.view svg');
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    // Both animals are drawn in the same strokes as everything around them.
    const SVG = 'http://www.w3.org/2000/svg';
    const draft = (parent, id, inside) => {
      const g = document.createElementNS(SVG, 'g');
      g.id = id;
      g.setAttribute('stroke', '#4f6872');
      g.setAttribute('stroke-linecap', 'round');
      g.setAttribute('stroke-linejoin', 'round');
      g.setAttribute('aria-hidden', 'true');
      g.setAttribute('pointer-events', 'none');
      g.style.opacity = 0;
      g.innerHTML = inside;
      parent.append(g);
      return g;
    };
    const bird = draft(picture, 'goose', `<path stroke-width="1.6" d="M-31 5C-16 -3 6 -5 24 -9C38 -12 49 -21 60 -24C65 -26 70 -24 73 -21L82 -18L72 -17C66 -16 62 -17 58 -14C48 -7 40 0 27 5C10 11 -14 11 -31 5L-47 9L-44 4L-49 0L-31 1"/>
      <circle cx="67" cy="-21" r="1.3" fill="#4f6872" stroke="none"/><path id="wing" stroke-width="1.6"/><path id="plume" stroke-width="1.1"/>`);
    const BODY = 'M-100 3C-100 -20 -66 -34 -22 -32C20 -30 50 -15 77 -8C84 -20 95 -29 110 -31C109 -19 103 -10 93 -4C102 0 109 8 111 19C97 18 85 11 76 3C52 15 20 30 -24 30C-64 30 -96 22 -100 3Z';
    let backs = '';
    for (let y = -30; y < 6; y += 4.5) backs += line(-104 + (y + 30) * 0.4, y, 112, y);
    const beast = draft(tide.querySelector('svg'), 'whale', `<clipPath id="whale-body"><path d="${BODY}"/></clipPath>
      <path clip-path="url(#whale-body)" stroke-width="1" stroke="#86a0a9" d="${backs}"/><path stroke-width="1.8" d="${BODY}"/>
      <path stroke-width="1.4" d="M-99 6C-84 14 -64 14 -50 5M-88 13C-74 21 -58 23 -42 21M-76 21C-64 26 -50 28 -36 27"/>
      <path stroke-width="1.6" fill="#e9eeef" d="M-26 13C-20 28 -8 41 9 46C8 33 2 21 -6 12"/><circle cx="-47" cy="-2" r="2" fill="#4f6872" stroke="none"/>
      <path id="spout" stroke-width="1.5"/>`);
    picture.style.touchAction = tide.style.touchAction = 'pan-y';

    const pose = () => {
      const f = 0.65 + 0.35 * Math.cos(goose.beat), h = (v) => n(v * f - 4);
      el('wing').setAttribute('d', `M17 -7C15 ${h(-26)} 4 ${h(-46)} -20 ${h(-60)}C-20 ${h(-42)} -20 ${h(-20)} -13 -3M22 -8C28 ${h(-26)} 26 ${h(-44)} 12 ${h(-62)}C10 ${h(-52)} 8 ${h(-46)} 5 ${h(-42)}`);
      el('plume').setAttribute('d', `M9 -6C5 ${h(-22)} -4 ${h(-36)} -14 ${h(-46)}M1 -5C-3 ${h(-16)} -9 ${h(-26)} -17 ${h(-33)}`);
      bird.setAttribute('transform', `translate(${n(goose.x)} ${n(goose.y - 3 * Math.cos(goose.beat))}) rotate(-7) scale(.86)`);
      bird.style.opacity = clamp(goose.show * 1.4 - 0.3, 0, 1);
      const b = Math.sin(whale.beat), s = 12 + 4 * Math.sin(whale.beat * 1.7);
      el('spout').setAttribute('d', `M-58 -37C-58 ${n(-37 - s)} -64 ${n(-42 - s)} -73 ${n(-39 - s)}M-55 -37C-55 ${n(-39 - s)} -49 ${n(-44 - s)} -40 ${n(-41 - s)}M-56.5 -40L-56.5 ${n(-44 - s)}`);
      beast.setAttribute('transform', `translate(${n(whale.x)} ${n(whale.y + 2.5 * b)}) rotate(${n(1.2 * b)}) scale(${whale.size.toFixed(3)})`);
      beast.style.opacity = clamp(whale.show * 1.4 - 0.3, 0, 1);
    };
    // A goose comes out near the hand after it has crossed some rain.
    const call = () => {
      const m = picture.getScreenCTM(), box = picture.getBoundingClientRect();
      const left = (box.left - m.e) / m.a + 62, right = (box.right - m.e) / m.a - 78, high = (box.top - m.f) / m.d + 66;
      for (let i = 0; i < 30; i++) {
        const x = clamp(hand.toX + (Math.random() - 0.5) * 260, left, right);
        const low = Math.min(ridge(x - 45), ridge(x), ridge(x + 45)) - 52;
        const y = clamp(hand.toY + (Math.random() - 0.5) * 190, high, 900);
        if (y > low) continue;
        Object.assign(goose, { x, y, show: 0, showTo: 1, born: performance.now(), walked: 0, next: 260 + Math.random() * 420, beat: Math.random() * 6 });
        return;
      }
    };
    const live = () => {
      const now = performance.now();
      hand.x += (hand.toX - hand.x) * 0.22;
      hand.y += (hand.toY - hand.y) * 0.22;
      hand.press += (hand.pressTo - hand.press) * 0.1;
      hand.speed += -hand.sway * 0.045 - hand.speed * 0.09;
      hand.sway = clamp(hand.sway + hand.speed, -26, 26);
      if (goose.showTo && now - goose.born > 2200 && (!hand.pressTo || Math.hypot(hand.toX - goose.x, hand.toY - goose.y) > 130)) goose.showTo = 0;
      goose.show += (goose.showTo - goose.show) * (goose.showTo ? 0.08 : 0.035);
      goose.beat += 0.085;
      goose.x += goose.showTo ? 0.12 : 1.5;
      goose.y -= goose.showTo ? 0.05 : 0.8;
      if (whale.showTo && now > whale.until && (!pressTo || Math.hypot(px - whale.x, (py - whale.y) * 1.3) > 150 * whale.size)) whale.showTo = 0;
      whale.show += (whale.showTo - whale.show) * 0.06;
      whale.beat += 0.03;
      const resting = !goose.showTo && goose.show < 0.01 && !whale.showTo && whale.show < 0.01
        && Math.abs(hand.pressTo - hand.press) < 0.01 && Math.abs(hand.sway) + Math.abs(hand.speed) < 0.05
        && Math.abs(hand.toX - hand.x) + Math.abs(hand.toY - hand.y) < 0.3;
      if (resting) { hand.press = hand.pressTo; hand.sway = hand.speed = 0; if (goose.show) goose.show = 0; if (whale.show) whale.show = 0; calm = false; }
      return resting;
    };
    const toLamp = (x) => { const m = picture.getScreenCTM(); return (x - m.e) / m.a; };

    // The sea below the picture: same lines, further apart the deeper they lie.
    const pour = () => {
      const width = tide.clientWidth, m = picture.getScreenCTM();
      const edge = picture.getBoundingClientRect().right;
      depth = tide.clientHeight;
      seed = 73;
      rows = [];
      for (let y = 2; y < depth; y += 7 * m.a * (1 + 2 * y / depth)) {
        const t = y / depth;
        let x = -rnd() * 80;
        while (x < width) {
          const end = x + 60 + rnd() * 260;
          const kept = x < edge - 40 || rnd() < 0.12 + t * 2;
          const white = rnd() < 0.09;
          if (kept) rows.push([x, end, y, white]);
          x = end + 8 + rnd() * 50 + t * 90;
        }
      }
      whale.size = clamp(width / 900, 0.8, 1.25);
      whale.x = width * (width < 900 ? 0.6 : 0.34);
      whale.y = depth * 0.42;
      el('tide-sea').setAttribute('stroke-width', n(1.3 * m.a));
      el('tide-foam').setAttribute('stroke-width', n(2.4 * m.a));
      el('tide-glow').setAttribute('stroke-width', n(2.3 * m.a));
    };
    const wave = (a, b, y) => {
      const swims = whale.show > 0.01 && b > whale.x - 300 && a < whale.x + 300;
      if (!swims && (press < 0.01 || b < px - 220 || a > px + 220 || Math.abs(y - py) > 200)) return line(a, y, b, y);
      let d = '';
      for (let x = a; ; x = Math.min(b, x + 14)) {
        const far = ((x - px) / 95) ** 2 + ((y - py) / 75) ** 2;
        let dy = press * 0.55 * (y - py) * Math.exp(-far);
        if (swims) {
          const mid = whale.y - 5 * whale.size;
          dy = dy * (1 - whale.show) + open(y - mid, whale.show * 47 * whale.size * Math.exp(-(((x - whale.x) / (124 * whale.size)) ** 4)));
        }
        d += `${d ? 'L' : 'M'}${n(x)} ${n(y + dy)}`;
        if (x >= b) return d;
      }
    };
    const flow = () => {
      const m = picture.getScreenCTM(), X = at * m.a + m.e;
      let water = '', white = '', glow = '', last = -1, i = 0;
      for (const [a, b, y, isFoam] of rows) {
        if (isFoam) white += wave(a, b, y); else water += wave(a, b, y);
        if (y !== last) {
          const w = (1 - y / depth) * (24 + 22 * Math.abs(Math.sin(i++ * 2.1))) * (0.4 + 0.6 * p);
          if (w > 2) glow += wave(X - w, X + w, y);
          last = y;
        }
      }
      el('tide-sea').setAttribute('d', water);
      el('tide-foam').setAttribute('d', white);
      el('tide-glow').setAttribute('d', glow);
    };
    const draw = () => {
      document.body.style.setProperty('--p', p.toFixed(3));
      scene();
      light(clamp(at, 20, 880));
      flow();
      pose();
    };
    const step = () => {
      at += (to - at) * 0.09;
      p += (goal - p) * 0.1;
      press += (pressTo - press) * 0.1;
      const resting = live();
      if (resting && Math.abs(to - at) < 0.4 && Math.abs(goal - p) < 0.002 && Math.abs(pressTo - press) < 0.01) {
        at = to; p = goal; press = pressTo; moving = false;
      }
      draw();
      if (moving) requestAnimationFrame(step);
    };
    const wake = () => {
      if (still) { at = to; goose.show = goose.showTo; whale.show = whale.showTo; calm = false; draw(); } else if (!moving) { moving = true; requestAnimationFrame(step); }
    };
    const sink = () => {
      const run = pinned.matches ? top.offsetHeight - innerHeight : top.offsetHeight * 0.7;
      goal = still ? 0 : clamp(scrollY / Math.max(1, run), 0, 1);
    };
    sink();
    p = goal;
    pour();
    draw();
    addEventListener('scroll', () => { const was = goal; sink(); if (goal !== was) wake(); }, { passive: true });
    addEventListener('resize', () => { sink(); pour(); draw(); wake(); });
    let rest = 0;
    for (const type of ['pointermove', 'pointerdown']) {
      picture.addEventListener(type, (e) => {
        const m = picture.getScreenCTM(), x = toLamp(e.clientX), y = (e.clientY - m.f) / m.d;
        clearTimeout(rest);
        to = clamp(x, 20, 880);
        if (!hand.pressTo && hand.press < 0.05) { hand.x = x; hand.y = y; } else {
          const dx = x - hand.toX;
          if (y < SHORE) { hand.speed = clamp(hand.speed + dx * 0.05, -4, 4); goose.walked += Math.abs(dx); }
        }
        hand.toX = x;
        hand.toY = y;
        hand.pressTo = 1;
        if (still) {
          hand.pressTo = 0;
          if (type === 'pointermove') goose.walked += 6;
          if (goose.showTo && Math.hypot(x - goose.x, y - goose.y) > 170) goose.showTo = 0;
        }
        if (!goose.showTo && goose.show < 0.02 && goose.walked > goose.next && y < ridge(x)) call();
        wake();
      });
      tide.addEventListener(type, (e) => {
        clearTimeout(rest);
        to = toLamp(e.clientX);
        px = e.clientX;
        py = e.clientY - tide.getBoundingClientRect().top;
        pressTo = still ? 0 : 1;
        const near = Math.hypot(px - whale.x, (py - whale.y) * 1.3) < 105 * whale.size;
        if (near) { whale.showTo = 1; whale.until = performance.now() + 2600; } else if (still) whale.showTo = 0;
        wake();
      });
    }
    // A finger lifts at once, so the lines close a little later than they would for a mouse.
    const letGo = (e) => {
      clearTimeout(rest);
      rest = setTimeout(() => { hand.pressTo = 0; pressTo = 0; wake(); }, e.pointerType === 'mouse' ? 0 : 700);
    };
    for (const type of ['pointerleave', 'pointercancel']) for (const place of [picture, tide]) place.addEventListener(type, letGo);
    document.querySelectorAll('[data-lamp]').forEach((a) => {
      const go = () => {
        to = +a.dataset.lamp;
        wake();
      };
      a.addEventListener('pointerenter', go);
      a.addEventListener('focus', go);
    });
  }

  // Corner navigation: appears after the first screen, lamp marks where you are.
  const corner = document.querySelector('.home .corner');
  if (corner) {
    const links = [...corner.querySelectorAll('a[href^="#"]')];
    const update = () => {
      corner.classList.toggle('show', el('top').getBoundingClientRect().bottom < innerHeight * 0.45);
      let now = null;
      for (const a of links) if (el(a.hash.slice(1)).getBoundingClientRect().top < innerHeight * 0.5) now = a;
      if (scrollY + innerHeight > document.documentElement.scrollHeight - 8) now = links[links.length - 1];
      links.forEach((a) => a.classList.toggle('on', a === now));
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }
})();
