/* Work videos: short, muted, looping clips that load only when they come near
 * the viewport and pause when they leave it. With prefers-reduced-motion they
 * do not autoplay; the poster stays and native controls let people play them.
 */
(() => {
  const vids = [...document.querySelectorAll('video[data-src]')];
  if (!vids.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const load = v => {
    if (v.dataset.loaded) return;
    v.dataset.loaded = '1';
    v.src = v.dataset.src;
    if (still.matches) v.controls = true;
  };
  const play = v => {
    if (still.matches) {
      v.controls = true;
      return;
    }
    const p = v.play();
    if (p) p.catch(() => { v.controls = true; });
  };

  if (!('IntersectionObserver' in window)) {
    vids.forEach(v => { v.preload = 'metadata'; load(v); play(v); });
    return;
  }

  // Start fetching a little before the clip scrolls into view.
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { load(e.target); near.unobserve(e.target); }
  }), { rootMargin: '400px 0px' });

  // Play only while actually visible.
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { load(v); play(v); } else v.pause();
  }), { threshold: 0.25 });

  vids.forEach(v => { near.observe(v); seen.observe(v); });
  still.addEventListener('change', () => vids.forEach(v => {
    if (still.matches) { v.pause(); v.controls = true; }
  }));
})();
