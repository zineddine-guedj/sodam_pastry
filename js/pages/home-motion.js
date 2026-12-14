"use strict";
/* Motion for the home page: scroll reveals, floating pastries, the cake made while you scroll, petals,
   and the little creme chantilly that follows the visitor.
   Does nothing when the visitor prefers reduced motion: the page is complete without it. */
(function () {
    const root = document.documentElement;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (calm.matches || !('IntersectionObserver' in window))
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
    document.querySelectorAll('[data-reveal], [data-reveal-group], .icing').forEach(node => reveals.observe(node));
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
    const now = { cake: 0, page: 0, x: 0, y: 0 };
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
    /* ---------- Piping bag: travels down with the page and pipes a line of creme chantilly ---------- */
    const piper = document.querySelector('.piper');
    const line = document.querySelector('.piper__line');
    const says = document.querySelector('.piper__says');
    const pageGoal = () => clamp(window.scrollY / Math.max(1, root.scrollHeight - window.innerHeight));
    let swirls = [];
    let pitch = 1; // distance between two swirls
    let room = 0; // length of the finished line
    // One swirl after the other, each lying on the one before
    function layLine() {
        if (!piper || !line)
            return;
        const size = piper.offsetWidth;
        pitch = size * 0.6;
        room = Math.max(0, window.innerHeight - piper.offsetTop - size * 0.7);
        swirls = Array.from({ length: Math.floor(room / pitch) }, (_, index) => {
            const swirl = document.createElementNS('http://www.w3.org/2000/svg', 'use');
            swirl.setAttribute('href', '#p-swirl');
            swirl.setAttribute('y', (index * pitch).toFixed(1));
            swirl.setAttribute('width', String(size));
            swirl.setAttribute('height', String(size * 0.8));
            return swirl;
        });
        line.replaceChildren(...swirls);
    }
    function paintPiper(progress, gap) {
        if (!piper || !says)
            return;
        const drawn = progress * room;
        const hurry = Math.max(-1, Math.min(1, gap * 12)); // how far behind the scroll it is
        swirls.forEach((swirl, index) => swirl.classList.toggle('is-piped', drawn >= (index + 0.4) * pitch));
        // The hand goes round once per swirl, and steadies when it has to rush
        const turn = drawn / pitch * Math.PI * 2;
        piper.style.setProperty('--x', `${(Math.sin(turn) * pitch * 0.2 * (1 - Math.abs(hurry))).toFixed(2)}px`);
        piper.style.setProperty('--y', `${drawn.toFixed(1)}px`);
        piper.style.setProperty('--lean', `${(hurry * -9).toFixed(2)}deg`);
        piper.style.setProperty('--squeeze', (Math.abs(hurry) * 0.12).toFixed(3));
        const home = progress > 0.985;
        piper.classList.toggle('is-home', home);
        piper.classList.toggle('is-talking', home || progress < 0.04);
        if (home)
            says.textContent = 'see you soon ♡';
        else if (progress < 0.04)
            says.textContent = 'follow me ♡';
    }
    function tick() {
        const goal = { cake: cakeGoal(), page: pageGoal(), x: pointer.x, y: pointer.y };
        let moving = false;
        Object.keys(goal).forEach(key => {
            const gap = goal[key] - now[key];
            const settled = Math.abs(gap) < 0.0005;
            now[key] = settled ? goal[key] : now[key] + gap * 0.14;
            if (!settled)
                moving = true;
        });
        paintTreats();
        paintCake(now.cake);
        paintPiper(now.page, goal.page - now.page);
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
    now.page = pageGoal();
    if (piper)
        piper.hidden = false;
    layLine();
    paintCake(now.cake);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', () => { layLine(); wake(); });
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
