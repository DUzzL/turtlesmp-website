// Screenshot carousel on the home page.
(async function () {
  const SLIDE_MS = 6500;
  const image = document.getElementById('gallery-image');
  const backdrop = document.getElementById('gallery-backdrop');
  const credit = document.getElementById('gallery-credit');
  const gallery = document.querySelector('.gallery');
  const prev = document.getElementById('gallery-prev');
  const next = document.getElementById('gallery-next');
  if (!image || !gallery || !prev || !next) return;

  try { await window.loadTurtleData('gallery-data.js'); } catch (error) { return; }

  // Keep the screenshot from the HTML as the first slide and shuffle the others.
  const first = image.getAttribute('src');
  const slides = window.TURTLE_GALLERY.filter(slide => slide.src !== first);
  for (let i = slides.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slides[i], slides[j]] = [slides[j], slides[i]];
  }
  slides.unshift(window.TURTLE_GALLERY.find(slide => slide.src === first) || { src: first, alt: image.alt, credit: credit.textContent });

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let hovering = false;
  let focused = false;
  let timer;
  let request = 0;

  function render(index) {
    current = (index + slides.length) % slides.length;
    const slide = slides[current];
    const requestId = ++request;
    const loaded = new Image();
    loaded.onload = () => {
      if (requestId !== request) return;
      // Fill the frame unless that would cut off a large part of the screenshot.
      const ratio = loaded.naturalWidth / loaded.naturalHeight;
      image.classList.toggle('is-uncropped', ratio < 1.7 || ratio > 2.1);
      image.src = slide.src;
      backdrop.src = slide.src;
      image.alt = slide.alt;
      credit.textContent = slide.credit;
      new Image().src = slides[(current + 1) % slides.length].src;
    };
    loaded.src = slide.src;
  }

  function schedule() {
    clearInterval(timer);
    if (!motion.matches && !document.hidden && !hovering && !focused) timer = setInterval(() => render(current + 1), SLIDE_MS);
  }

  prev.addEventListener('click', () => { render(current - 1); schedule(); });
  next.addEventListener('click', () => { render(current + 1); schedule(); });
  gallery.addEventListener('mouseenter', () => { hovering = true; schedule(); });
  gallery.addEventListener('mouseleave', () => { hovering = false; schedule(); });
  gallery.addEventListener('focusin', () => { focused = true; schedule(); });
  gallery.addEventListener('focusout', event => {
    if (!gallery.contains(event.relatedTarget)) { focused = false; schedule(); }
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  schedule();
})();
