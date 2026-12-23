import { qs, qsa, rafThrottle, clamp } from './utils.js';

/** Handles sticky styling, directional visibility and active section. */
export function initNavbar() {
  const header = qs('[data-header]');
  const progress = qs('[data-scroll-progress]');
  if (!header) return;

  const HIDE_TOLERANCE = 6; // px of consistent movement before flipping direction, absorbs scroll jitter
  let lastY = window.scrollY;
  let suppressHide = false;
  // Hide only once the visitor scrolls: the browser restoring the scroll
  // position on back/forward also fires scroll events and must not count.
  let hasInteracted = false;
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((type) => {
    window.addEventListener(type, () => { hasInteracted = true; }, { passive: true, once: true });
  });
  const updateHeader = rafThrottle(() => {
    const currentY = window.scrollY;
    header.classList.toggle('is-scrolled', currentY > 24);

    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? clamp(0, currentY / max, 1) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }

    if (suppressHide || !hasInteracted) {
      lastY = currentY;
      return;
    }
    if (currentY <= 180) {
      header.classList.remove('is-hidden');
      lastY = currentY;
      return;
    }
    const delta = currentY - lastY;
    if (Math.abs(delta) > HIDE_TOLERANCE) {
      header.classList.toggle('is-hidden', delta > 0);
      lastY = currentY;
    }
  });
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  updateHeader();

  // A nav-link click triggers an animated scroll (smooth-scroll.js); ignore
  // that programmatic motion so the header doesn't flicker mid-jump.
  document.addEventListener('smooth-scroll:navigate-start', () => {
    suppressHide = true;
    header.classList.remove('is-hidden');
  });
  document.addEventListener('smooth-scroll:navigate-end', () => {
    suppressHide = false;
    lastY = window.scrollY;
  });

  const links = qsa('[data-section-link]');
  const sections = links.map((link) => qs(link.getAttribute('href'))).filter(Boolean);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-35% 0px -55%', threshold: 0 });
  sections.forEach((section) => observer.observe(section));
}
