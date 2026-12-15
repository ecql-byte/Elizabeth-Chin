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
