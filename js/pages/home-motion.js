"use strict";
/* Motion for the home page: scroll reveals, floating pastries, the cake made while you scroll, petals,
   and the dashed line of cream drawn through the page.
   Does nothing when the visitor prefers reduced motion or paused the animations:
   the page is complete without it. */
(function () {
    const root = document.documentElement;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    // "Pause animations" / "Play animations" in the footer: start again in the other version
    document.addEventListener('sodam:motion', () => location.reload());
    if (calm.matches || window.SodamI18n.isPaused() || !('IntersectionObserver' in window))
        return;
    // Asked for calm while the page is open: reload into the still version
    calm.addEventListener('change', () => { if (calm.matches)
        location.reload(); });
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const easeOut = (t) => 1 - (1 - t) ** 3;
    const easeOutBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    /* ---------- Reveal once, when it enters the screen ---------- */
    const reveals = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting)
            return;
        entry.target.classList.add('is-visible');
        reveals.unobserve(entry.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    root.classList.add('has-motion');
    document.querySelectorAll('[data-reveal], [data-reveal-group], .icing, .sticker').forEach(node => reveals.observe(node));
    function startPetals(canvas) {
        const context = canvas.getContext('2d');
        if (!context)
            return;
        const style = getComputedStyle(root);
        const colors = ['--color-dusty-rose', '--color-linen', '--color-beige', '--color-dusty-rose'].map(name => style.getPropertyValue(name).trim());
        let width = 0;
        let height = 0;
        let frame = 0;
        let last = 0;
        const petals = Array.from({ length: Number(canvas.dataset.petals) || 16 }, (_, i) => ({
            x: Math.random(), y: Math.random(), size: 4 + Math.random() * 6, speed: 0.03 + Math.random() * 0.04,
            sway: 12 + Math.random() * 26, phase: Math.random() * Math.PI * 2, spin: 0.4 + Math.random() * 0.8, color: colors[i % colors.length] ?? ''
        }));
        const resize = () => {
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
        };
        const draw = (now) => {
            const seconds = Math.min(0.05, (now - last) / 1000);
            last = now;
            context.clearRect(0, 0, width, height);
            // Phones get fewer petals. Wider screens keep the middle clear for the text.
            const wide = width >= 768;
            for (const petal of wide ? petals : petals.slice(0, Math.ceil(petals.length / 2))) {
                const lane = wide ? (petal.x < 0.5 ? petal.x * 0.56 : 1 - (1 - petal.x) * 0.56) : petal.x;
                petal.y += petal.speed * seconds;
                if (petal.y > 1.05) {
                    petal.y = -0.05;
                    petal.x = Math.random();
                }
                const time = now / 1000 * petal.spin + petal.phase;
                context.save();
                context.translate(lane * width + Math.sin(time) * petal.sway, petal.y * height);
                context.rotate(time);
                context.scale(1, 0.45 + 0.4 * Math.abs(Math.cos(time * 0.8))); // turning in the air
                context.beginPath();
                context.moveTo(0, -petal.size);
                context.bezierCurveTo(petal.size, -petal.size * 0.6, petal.size * 0.8, petal.size * 0.8, 0, petal.size);
                context.bezierCurveTo(-petal.size * 0.8, petal.size * 0.8, -petal.size, -petal.size * 0.6, 0, -petal.size);
                context.fillStyle = petal.color;
                context.fill();
                context.restore();
            }
            frame = requestAnimationFrame(draw);
        };
        new ResizeObserver(resize).observe(canvas);
        new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame);
            if (entry?.isIntersecting) {
                last = performance.now();
                frame = requestAnimationFrame(draw);
            }
        }).observe(canvas);
    }
    document.querySelectorAll('.petals').forEach(startPetals);
    /* ---------- Elements linked to the scroll ---------- */
    const hero = document.querySelector('.hero');
    const treats = [...document.querySelectorAll('.hero__treat')].map(node => ({ node, depth: Number(node.dataset.depth) }));
    const making = document.querySelector('.making');
    const stage = document.querySelector('.making__stage');
    const captions = [...document.querySelectorAll('.making__caption')];
    const captionStarts = [0, 0.42, 0.62];
    const pieces = [...document.querySelectorAll('.piece')].map(node => ({
        node, from: Number(node.dataset.from), to: Number(node.dataset.to),
        drops: node.classList.contains('piece--drop'),
        ease: node.classList.contains('piece--pop') ? easeOutBack : easeOut
    }));
    // Falls for the first 65% of its time, then flattens and springs back
    const fall = (t) => Math.min(1, (t / 0.65) ** 2);
    const squash = (t) => t > 0.65 ? Math.sin((t - 0.65) / 0.35 * Math.PI) * 0.16 : 0;
    const pointer = { x: 0, y: 0 };
    // "now" follows "goal" a little behind, so wheel steps feel soft
    const now = { cake: 0, tip: 0, lean: 0, x: 0, y: 0 };
    let frame = 0;
    let baked = 0; // the furthest the cake has come: it is made once and never taken apart
    // Starts while the section is still coming up, so the cake is under way when the stage stops
    const cakeGoal = () => {
        if (!making || !stage || !making.classList.contains('is-live'))
            return 1;
        const lead = window.innerHeight * 0.45;
        const travel = making.offsetHeight - stage.offsetHeight;
        const passed = parseFloat(getComputedStyle(stage).top) - making.getBoundingClientRect().top;
        baked = Math.max(baked, clamp((lead + passed) / (lead + travel)));
        return baked;
    };
    function paintCake(progress) {
        pieces.forEach(({ node, from, to, ease, drops }) => {
            const t = clamp((progress - from) / (to - from));
            node.style.setProperty('--t', (drops ? fall(t) : ease(t)).toFixed(4));
            if (drops)
                node.style.setProperty('--squash', squash(t).toFixed(4));
        });
        const current = captionStarts.filter(start => progress >= start).length - 1;
        captions.forEach((caption, index) => {
            caption.classList.toggle('is-current', index === current);
            caption.classList.toggle('is-past', index < current);
        });
        stage?.style.setProperty('--party', clamp((progress - 0.82) / 0.08).toFixed(3));
    }
    // The pastries float by themselves (home.css). This only adds a nudge from the mouse.
    function paintTreats() {
        treats.forEach(({ node, depth }) => {
            const x = now.x * depth * 26;
            const y = now.y * depth * 20;
            node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        });
    }
    const SVG = 'http://www.w3.org/2000/svg';
    const main = document.querySelector('main');
    const trail = document.querySelector('.trail');
    const trailLine = document.querySelector('.trail__line');
    const trailEnd = document.querySelector('.trail__end');
    const bag = document.querySelector('.trail__bag');
    let legs = [];
    let line = [];
    let furthest = 0; // the lowest place reached. The cream stays there when scrolling back up.
    let piped = 0;
    const svg = (name, attributes) => {
        const node = document.createElementNS(SVG, name);
        Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
        return node;
    };
    // Down a margin, with a slightly unsteady hand
    function down(x, top, bottom) {
        const steps = Math.max(2, Math.ceil((bottom - top) / 10));
        const waves = Math.max(1, Math.round((bottom - top) / 150));
        return Array.from({ length: steps + 1 }, (_, i) => [x + Math.sin(i / steps * waves * Math.PI) * Math.min(5, x * 0.3), top + (bottom - top) * i / steps]);
    }
    // Under the hero: in from the left with one loop, then a round corner down
    function opening(x1, x2, y, radius) {
        const points = [];
        const turn = Math.PI * 2;
        const size = radius * 0.8;
        const middle = x1 + (x2 - x1) * 0.3;
        const sag = (start, end) => {
            for (let i = 0; i <= 24; i++)
                points.push([start + (end - start) * i / 24, y + Math.sin(i / 24 * Math.PI) * radius * 0.45]);
        };
        sag(x1, middle - size * 0.65);
        for (let i = 0; i <= 28; i++)
            points.push([middle + size * (1.3 * (i / 28 - 0.5) + Math.sin(i / 28 * turn)), y - size * (1 - Math.cos(i / 28 * turn))]);
        sag(middle + size * 0.65, x2 - radius);
        for (let i = 0; i <= 10; i++)
            points.push([x2 - radius * (1 - Math.sin(i / 10 * turn / 4)), y + radius * (1 - Math.cos(i / 10 * turn / 4))]);
        return points;
    }
    // From one margin to the other: a long gentle slope. The last one arrives flat, at the cupcake.
    function glide(x1, x2, y, drop, last) {
        const [a, b, c, d] = last
            ? [[x1, y - drop], [x1, y + drop * 0.6], [(x1 + x2) / 2, y + drop * 0.5], [x2, y]]
            : [[x1, y - drop], [x1, y + drop * 0.7], [x2, y - drop * 0.7], [x2, y + drop]];
        return Array.from({ length: 61 }, (_, i) => {
            const t = i / 60;
            const s = 1 - t;
            const at = (axis) => s ** 3 * a[axis] + 3 * s * s * t * b[axis] + 3 * s * t * t * c[axis] + t ** 3 * d[axis];
            return [at(0), at(1)];
        });
    }
    function layTrail() {
        if (!main || !trail || !trailLine || !trailEnd)
            return;
        const sections = [...main.querySelectorAll(':scope > section')].filter(section => section.offsetHeight > 0);
        const [first, second] = sections;
        const last = sections.at(-1);
        if (!first || !second || !last)
            return;
        const origin = main.getBoundingClientRect().top;
        const width = main.clientWidth;
        const content = (section) => {
            // The stage of the cake sticks while scrolling, so only the section itself can be measured
            const box = (section === making ? section : section.querySelector('.container') || section).getBoundingClientRect();
            return { top: box.top - origin, bottom: box.bottom - origin };
        };
        const inner = last.querySelector('.container');
        const margin = inner ? inner.getBoundingClientRect().left + parseFloat(getComputedStyle(inner).paddingLeft) : 20;
        const inset = Math.min(44, Math.max(9, margin * 0.5));
        const lastContent = content(last).bottom;
        const mainBottom = main.offsetHeight;
        // The line, leg by leg: across, down, across, down...
        const shapes = [];
        let x = width - inset;
        let y = first.getBoundingClientRect().bottom - origin + 2;
        let drop = width >= 768 ? 30 : 18;
        shapes.push({ level: true, points: opening(-60, x, y, drop) });
        sections.slice(1).forEach((section, index) => {
            const next = sections[index + 2];
            const start = y + drop;
            const above = content(section).bottom;
            const space = (next ? content(next).top : mainBottom) - above;
            drop = Math.min(width >= 768 ? 64 : 34, space * 0.3);
            y = next ? above + space * 0.45 : lastContent + space * 0.74;
            shapes.push({ level: false, points: down(x, start, y - drop) });
            const opposite = next ? width - x : width / 2;
            shapes.push({ level: true, points: glide(x, opposite, y, drop, !next) });
            x = opposite;
        });
        let at = 0;
        let cue = 0;
        line = [];
        const masks = svg('defs', {});
        legs = shapes.map(({ points, level }, index) => {
            const start = at;
            let before = points[0];
            points.forEach(point => {
                if (before)
                    at += Math.hypot(point[0] - before[0], point[1] - before[1]);
                line.push({ x: point[0], y: point[1], at });
                before = point;
            });
            const from = cue;
            const end = points.at(-1)?.[1] ?? 0;
            // A crossing gets some scroll of its own, or it would be over in a blink
            cue = level ? Math.max(end, from) + 150 : Math.max(end, from + 1);
            if (index === 0)
                cue = end + 100;
            const d = 'M' + points.map(point => point.map(value => value.toFixed(1)).join(' ')).join('L');
            const length = at - start;
            const dash = length / Math.max(1, Math.round(length / (width >= 768 ? 22 : 16)));
            const mask = svg('mask', { id: `trail-${index}`, maskUnits: 'userSpaceOnUse', x: -80, y: Math.min(...points.map(point => point[1])) - 12, width: width + 160, height: Math.max(...points.map(point => point[1])) - Math.min(...points.map(point => point[1])) + 24 });
            const cover = svg('path', { d, class: 'trail__cover', pathLength: 1 });
            mask.append(cover);
            masks.append(mask);
            const group = svg('g', {});
            ['edge', 'cream'].forEach(layer => group.append(svg('path', { d, class: `trail__${layer}`, 'stroke-dasharray': `${(dash * 0.52).toFixed(3)} ${(dash * 0.48).toFixed(3)}` })));
            return { group, cover, start, length, from: index === 0 ? y0(points) : from, to: cue };
        });
        trailLine.replaceChildren(masks, ...legs.map(leg => leg.group));
        trailEnd.style.left = `${x}px`;
        trailEnd.style.top = `${y}px`;
        now.tip = tipGoal();
        piped = lengthAt(furthest);
    }
    const y0 = (points) => points[0]?.[1] ?? 0;
    function lengthAt(place) {
        let length = 0;
        legs.forEach(leg => { length += leg.length * clamp((place - leg.from) / (leg.to - leg.from)); });
        return length;
    }
    // Pipes a little below the middle of the screen, and reaches the very end with the last of the scroll
    function tipGoal() {
        if (!main)
            return 0;
        const screen = window.innerHeight;
        const left = root.scrollHeight - screen - window.scrollY;
        const place = screen * (1 - 0.38 * clamp(left / (screen * 0.8))) - main.getBoundingClientRect().top;
        furthest = Math.max(furthest, place);
        return lengthAt(place);
    }
    function placeAt(length) {
        let low = 0;
        let high = line.length - 1;
        while (high - low > 1) {
            const middle = (low + high) >> 1;
            if ((line[middle]?.at ?? 0) <= length)
                low = middle;
            else
                high = middle;
        }
        const a = line[low];
        const b = line[high];
        if (!a || !b)
            return null;
        const t = clamp((length - a.at) / (b.at - a.at || 1));
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    // The bag lies down in the direction it travels, and leans towards the page when it goes down a margin
    function leanGoal() {
        const before = placeAt(now.tip - 24);
        const after = placeAt(now.tip + 24);
        if (!before || !after || !main)
            return 0;
        const run = Math.hypot(after.x - before.x, after.y - before.y) || 1;
        const inwards = before.x < main.clientWidth / 2 ? 1 : -1;
        const lean = main.clientWidth < 768 ? 10 : 34; // phones: stay off the text
        return 64 * (after.x - before.x) / run + lean * inwards * Math.abs(after.y - before.y) / run;
    }
    function paintTrail(gap) {
        if (!trail || !bag || !main)
            return;
        piped = Math.max(piped, now.tip);
        legs.forEach((leg, index) => {
            const done = clamp((piped - leg.start) / leg.length);
            leg.group.style.display = done > 0 ? '' : 'none';
            // Only the leg being piped needs its mask
            if (done < 1) {
                leg.group.setAttribute('mask', `url(#trail-${index})`);
                leg.cover.style.strokeDashoffset = (1 - done).toFixed(4);
            }
            else
                leg.group.removeAttribute('mask');
        });
        const tip = placeAt(now.tip);
        if (!tip)
            return;
        const hurry = Math.max(-1, Math.min(1, gap / 300)); // how far behind the scroll it is
        bag.style.setProperty('--x', `${tip.x.toFixed(1)}px`);
        bag.style.setProperty('--y', `${tip.y.toFixed(1)}px`);
        bag.style.setProperty('--lean', `${now.lean.toFixed(2)}deg`);
        bag.style.setProperty('--squeeze', (Math.abs(hurry) * 0.14).toFixed(3));
        const total = line.at(-1)?.at ?? 0;
        trail.classList.toggle('is-served', total > 0 && piped > total - 20);
        trail.classList.toggle('is-resting', total > 0 && now.tip > total - 20);
    }
    function tick() {
        const goal = { cake: cakeGoal(), tip: tipGoal(), lean: leanGoal(), x: pointer.x, y: pointer.y };
        const gapOfTip = goal.tip - now.tip;
        let moving = false;
        Object.keys(goal).forEach(key => {
            const gap = goal[key] - now[key];
            const settled = Math.abs(gap) < (key === 'tip' || key === 'lean' ? 0.5 : 0.0005);
            now[key] = settled ? goal[key] : now[key] + gap * (key === 'tip' ? 0.09 : 0.14);
            if (!settled)
                moving = true;
        });
        paintTreats();
        paintCake(now.cake);
        paintTrail(gapOfTip);
        frame = moving ? requestAnimationFrame(tick) : 0;
    }
    const wake = () => { if (!frame)
        frame = requestAnimationFrame(tick); };
    // Very short screens (a phone on its side) keep the still version of the cake
    const tallEnough = window.matchMedia('(min-height: 30rem)');
    const setLive = () => { making?.classList.toggle('is-live', tallEnough.matches); wake(); };
    tallEnough.addEventListener('change', setLive);
    setLive();
    now.cake = cakeGoal();
    if (trail)
        trail.hidden = false;
    // The page grows when photos and creations arrive: lay the line again
    if (main)
        new ResizeObserver(() => { layTrail(); wake(); }).observe(main);
    paintCake(now.cake);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    if (window.matchMedia('(hover: hover)').matches) {
        hero?.addEventListener('pointermove', event => {
            pointer.x = event.clientX / window.innerWidth - 0.5;
            pointer.y = event.clientY / window.innerHeight - 0.5;
            wake();
        });
    }
    // Pause the endless loops when they are off screen
    const sleepers = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('is-asleep', !entry.isIntersecting)));
    [hero, making].forEach(node => { if (node)
        sleepers.observe(node); });
})();
