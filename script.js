// Day / night switch. The saved choice is applied in <head> before the page paints.
const root = document.documentElement;
const modeToggle = document.getElementById('modeToggle');

function showMode() {
    const night = root.classList.contains('night');
    modeToggle.setAttribute('aria-pressed', String(night));
    modeToggle.title = night ? 'Switch to day' : 'Switch to night';
}

modeToggle.addEventListener('click', () => {
    const night = root.classList.toggle('night');
    try {
        localStorage.setItem('daydream-mode', night ? 'night' : 'day');
    } catch (e) { /* storage blocked: the switch still works for this visit */ }
    showMode();
});
showMode();

// Back to top button
const topBtn = document.getElementById('topBtn');
const updateTopBtn = () => topBtn.classList.toggle('show', window.scrollY > 400);
window.addEventListener('scroll', updateTopBtn, { passive: true });
topBtn.addEventListener('click', () => window.scrollTo({ top: 0 }));
updateTopBtn();

// The plane in the header tows the name across the sky, over and over.
// It follows a path, and the banner is drawn along the same path behind it.
(() => {
    const $ = id => document.getElementById(id);
    const link = $('flight');
    const svg = link.querySelector('svg');
    const name = link.querySelector('.name').textContent.trim();
    const runway = document.querySelector('.runway');
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    const NOSE = 106;     // plane length in front of the tow hook
    const LEAD = 48;      // rope between the hook and the banner
    const HALF = 25;      // half the banner's height
    const SPEED = 115;    // per second
    const REST = 1.2;     // seconds of empty sky between passes

    let banner = 285;     // banner length, measured once the font has loaded
    let height = 0, start = 0, middle = 0, exit = 0;
    let x = 0, speed = SPEED, clock = 0, rest = 0, last = 0;
    let held = false, visible = true;

    const path = at => height + 9 * Math.sin((at - start) / 150);

    function layout() {
        const box = svg.getBoundingClientRect(), strip = runway.getBoundingClientRect();
        const total = NOSE + LEAD + banner;
        const scale = Math.min(1, strip.width / total, strip.height / 80);
        $('rig').setAttribute('transform', `scale(${scale})`);
        height = (strip.top - box.top + strip.height / 2) / scale + 5;
        start = -NOSE - 10;
        middle = (strip.left - box.left + strip.width / 2) / scale + total / 2 - NOSE;
        exit = box.width / scale + LEAD + banner + 10;
    }

    function draw() {
        const bob = 1.4 * Math.sin(clock * 1.7);
        const line = points => 'M' + points.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
        const ripple = back => 6 * (.25 + .75 * back / banner) * Math.sin(back / 31 - clock * 5.2);

        // A point on the banner: so far behind its front edge, so far below its middle
        const spot = (back, down) => [x - LEAD - back, path(x - LEAD - back) + ripple(back) + down + bob];
        const row = (down, upTo) => Array.from({ length: 37 }, (_, i) => spot(i / 36 * upTo, down));

        const top = row(-HALF, banner), bottom = row(HALF, banner);
        const hook = [x, path(x) + bob], knot = [x - 24, path(x - 24) + bob];
        const tilt = Math.atan2(path(x + 84) - path(x), 84) * 180 / Math.PI + 1.6 * Math.sin(clock * 1.7 + 1.1);

        $('plane').setAttribute('transform', `translate(${hook[0].toFixed(1)} ${hook[1].toFixed(1)}) rotate(${tilt.toFixed(1)})`);
        $('cloth').setAttribute('d', line([...top, spot(banner - 17, 0), ...bottom.slice().reverse()]) + 'Z');
        $('trim').setAttribute('d', line(row(7 - HALF, banner - 12)) + line(row(HALF - 7, banner - 12)));
        $('nameline').setAttribute('d', line(row(11.5, banner - 16).reverse()));
        $('pole').setAttribute('d', line([top[0], bottom[0]]));
        $('rope').setAttribute('d', line([hook, knot, top[0]]) + line([knot, bottom[0]]));
    }

    function tick(now) {
        requestAnimationFrame(tick);
        const dt = Math.min(.05, (now - last) / 1000 || 0);
        last = now;
        if (!visible || still.matches) return;
        clock += dt;
        if (x >= exit) {
            rest += dt;
            if (rest > REST) { x = start; rest = 0; }
            return;
        }
        speed += ((held ? 0 : SPEED) - speed) * Math.min(1, dt * 3);
        x += speed * dt;
        draw();
    }

    // With reduced motion on, the plane stays parked in the middle
    function begin() {
        layout();
        x = still.matches ? middle : start;
        draw();
    }

    // Pointing at the banner, or tabbing to it, holds it still
    for (const part of link.querySelectorAll('.cloth, .name, #plane')) {
        part.addEventListener('pointerenter', () => { held = true; });
        part.addEventListener('pointerleave', () => { held = false; });
    }
    link.addEventListener('focus', () => {
        if (!link.matches(':focus-visible')) return;
        held = true; speed = 0; x = middle; draw();
    });
    link.addEventListener('blur', () => { held = false; });

    still.addEventListener('change', begin);
    new IntersectionObserver(seen => { visible = seen[0].isIntersecting; }).observe(document.querySelector('.head'));

    document.fonts.load('600 34px Fredoka').catch(() => {}).then(() => {
        const pen = document.createElement('canvas').getContext('2d');
        pen.font = '600 34px Fredoka, "Trebuchet MS", sans-serif';
        banner = pen.measureText(name).width + 62;
        begin();
        link.classList.add('ready');
        new ResizeObserver(() => { layout(); if (still.matches) x = middle; draw(); }).observe(link);
        requestAnimationFrame(tick);
    });
})();
