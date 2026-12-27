// Screenshot grid and lightbox on the gallery page.
(async function () {
  const list = document.getElementById('shots');
  const lightbox = document.getElementById('lightbox');
  const image = document.getElementById('lightbox-image');
  const credit = document.getElementById('lightbox-credit');

  try {
    await window.loadTurtleData('gallery-data.js');
  } catch (error) {
    list.insertAdjacentHTML('beforebegin', '<p>The screenshots could not be loaded. Please reload the page.</p>');
    return;
  }

  // New screenshots are added at the end of the data file, so show the end first.
  const shots = [...window.TURTLE_GALLERY].reverse();
  let current = 0;

  function show(index) {
    current = (index + shots.length) % shots.length;
    const shot = shots[current];
    image.src = '../' + shot.src;
    image.alt = shot.alt;
    credit.textContent = shot.credit;
  }

  shots.forEach((shot, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const thumb = document.createElement('img');
    const caption = document.createElement('span');
    button.type = 'button';
    thumb.loading = 'lazy';
    thumb.width = 640;
    thumb.height = 360;
    thumb.alt = shot.alt;
    // Fall back to the full image if nobody created a thumbnail.
    thumb.onerror = () => { thumb.onerror = null; thumb.src = '../' + shot.src; };
    thumb.src = '../' + shot.src.replace('gallery/', 'gallery/thumbs/');
    caption.textContent = shot.credit;
    button.append(thumb, caption);
    button.addEventListener('click', () => { show(index); lightbox.showModal(); });
    item.append(button);
    list.append(item);
  });

  document.getElementById('lightbox-prev').addEventListener('click', () => show(current - 1));
  document.getElementById('lightbox-next').addEventListener('click', () => show(current + 1));
  document.getElementById('lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
  lightbox.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  lightbox.addEventListener('close', () => {
    image.removeAttribute('src');
    list.children[current].firstChild.focus();
  });
})();
