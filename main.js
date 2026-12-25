document.querySelectorAll('[data-google-form]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (link.getAttribute('href') === '#') {
      event.preventDefault();
    }
  });
});

document.querySelectorAll('.payment-toggle').forEach((button) => {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  const details = panel.closest('details');

  button.addEventListener('click', () => {
    details.open = !details.open;
    button.setAttribute('aria-expanded', String(details.open));
  });
  details.querySelector('summary').hidden = true;
  button.hidden = false;
});

const lineDialog = document.querySelector('#line-dialog');
if (typeof lineDialog.showModal === 'function') {
  let lineTrigger;

  document.querySelectorAll('[data-line-modal]').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      lineTrigger = link;
      lineDialog.showModal();
    });
  });

  lineDialog.querySelector('.line-dialog-close').addEventListener('click', () => lineDialog.close());
  lineDialog.addEventListener('click', (event) => {
    if (event.target === lineDialog) lineDialog.close();
  });
  lineDialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') event.stopPropagation();
  });
  lineDialog.addEventListener('close', () => lineTrigger.focus());
}

// Keep all links available when JavaScript is disabled.
const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
const compactNavigation = window.matchMedia('(max-width: 79.999rem)');

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.hidden = false;
closeMenu();
compactNavigation.addEventListener('change', closeMenu);

menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
});

navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link && compactNavigation.matches) {
    closeMenu();
    const destination = document.getElementById(link.hash.slice(1));
    destination.setAttribute('tabindex', '-1');
    destination.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuToggle.focus();
  }
});

// Content stays visible by default, including before the observer runs.
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        target.classList.add('is-revealed');
        observer.unobserve(target);
      }
    });
  });

  document.querySelectorAll(
    '.section-heading, .highlight-grid > li, .brewery, .brewery-scenes, ' +
    '.testimonial, .timeline > details, .travel-grid > *, .rates, ' +
    '.briefing-grid > *, .signup-grid > *, #faq details, .contact-grid'
  ).forEach((element) => revealObserver.observe(element));
}

const carousel = document.querySelector('.hero-photo');
const slideList = carousel.querySelector('.hero-slides');
const slides = [...slideList.querySelectorAll('.hero-slide')];
const controls = carousel.querySelector('.hero-controls');
const dots = [...controls.querySelectorAll('.hero-dots button')];
const rotationInterval = 3500;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let slideIndex = 0;
let rotationTimer;
let mouseOver = carousel.matches(':hover') && window.matchMedia('(hover: hover)').matches;
let touchStart;

function scheduleRotation() {
  window.clearTimeout(rotationTimer);
  const paused = reducedMotion.matches || document.hidden || touchStart || mouseOver ||
    carousel.matches(':focus-within');
  slideList.setAttribute('aria-live', paused ? 'polite' : 'off');
  if (!paused) {
    rotationTimer = window.setTimeout(() => showSlide(slideIndex + 1), rotationInterval);
  }
}

function showSlide(index) {
  const nextIndex = (index + slides.length) % slides.length;
  if (nextIndex !== slideIndex) {
    slides[slideIndex].hidden = true;
    dots[slideIndex].removeAttribute('aria-current');
    slideIndex = nextIndex;
    dots[slideIndex].setAttribute('aria-current', 'true');
    slides[slideIndex].hidden = false;
  }
  scheduleRotation();
}

controls.querySelector('.hero-prev').addEventListener('click', () => showSlide(slideIndex - 1));
controls.querySelector('.hero-next').addEventListener('click', () => showSlide(slideIndex + 1));
dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));

function updateMouseHover(event) {
  if (event.pointerType === 'mouse') {
    mouseOver = event.type === 'pointerenter';
    scheduleRotation();
  }
}

carousel.addEventListener('pointerenter', updateMouseHover);
carousel.addEventListener('pointerleave', updateMouseHover);
carousel.addEventListener('focusin', scheduleRotation);
carousel.addEventListener('focusout', () => window.setTimeout(scheduleRotation, 0));
document.addEventListener('visibilitychange', scheduleRotation);
reducedMotion.addEventListener('change', scheduleRotation);

slideList.addEventListener('touchstart', (event) => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
  scheduleRotation();
}, { passive: true });

slideList.addEventListener('touchend', (event) => {
  const start = touchStart;
  touchStart = null;
  if (start) {
    const end = event.changedTouches[0];
    const horizontal = end.clientX - start.clientX;
    const vertical = end.clientY - start.clientY;
    if (Math.abs(horizontal) > 45 && Math.abs(horizontal) > Math.abs(vertical)) {
      showSlide(slideIndex + (horizontal < 0 ? 1 : -1));
      return;
    }
  }
  scheduleRotation();
}, { passive: true });

slideList.addEventListener('touchcancel', () => {
  touchStart = null;
  scheduleRotation();
}, { passive: true });

controls.hidden = false;
carousel.classList.add('is-interactive');
scheduleRotation();

// Keep the original cards in itinerary order for reading and keyboard navigation.
function setupCardCarousel(section) {
  const track = section.querySelector('.sights-track');
  const cards = [...track.children];
  const controls = section.querySelector('.sights-controls');
  const dotGroup = controls.querySelector('.sights-dots');
  const count = cards.length;

  function cloneCard(card) {
    const copy = card.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach((link) => {
      link.tabIndex = -1;
      link.addEventListener('mousedown', (event) => event.preventDefault());
    });
    return copy;
  }

  // Each duplicate has the same visible neighbors as its original at the seam.
  track.prepend(...cards.map(cloneCard));
  track.append(...cards.map(cloneCard));
  const positions = [...track.children];
  let current = 0;
  let rotationTimer;
  let settleTimer;
  let autoStartedAt;
  let touching = false;
  let hovered = section.matches(':hover') && window.matchMedia('(hover: hover)').matches;

  const cardDots = cards.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', card.querySelector('h3')?.textContent ?? card.querySelector('img').alt);
    button.setAttribute('aria-controls', track.id);
    button.addEventListener('click', () => moveTo(count + index));
    dotGroup.append(button);
    return button;
  });
  cardDots[current].setAttribute('aria-current', 'true');

  function schedule() {
    autoStartedAt = undefined;
    scheduleRotation();
  }

  function scheduleRotation() {
    window.clearTimeout(rotationTimer);
    if (!hovered && !touching && !settleTimer && !document.hidden &&
        !reducedMotion.matches && !section.matches(':focus-within')) {
      const delay = autoStartedAt === undefined
        ? rotationInterval
        : Math.max(500, rotationInterval - (performance.now() - autoStartedAt));
      rotationTimer = window.setTimeout(() => step(1, performance.now()), delay);
    }
  }

  function nearestPosition() {
    const cardStep = positions[1].offsetLeft - positions[0].offsetLeft;
    return Math.round(track.scrollLeft / cardStep);
  }

  function updateCurrent() {
    const position = nearestPosition();
    const index = position % count;
    cardDots[current].removeAttribute('aria-current');
    current = index;
    cardDots[current].setAttribute('aria-current', 'true');
    return position;
  }

  function settle() {
    settleTimer = undefined;
    const position = updateCurrent();
    if (!touching && position !== count + current) {
      // Keep the start time through the extra scroll event at the loop seam.
      track.scrollLeft = cards[current].offsetLeft;
      scheduleRotation();
      return;
    }
    scheduleRotation();
    autoStartedAt = undefined;
  }

  function moveTo(position, startedAt) {
    autoStartedAt = startedAt;
    track.scrollTo({
      left: positions[position].offsetLeft,
      behavior: reducedMotion.matches ? 'instant' : 'smooth'
    });
    scheduleRotation();
  }

  function step(direction, startedAt) {
    const position = updateCurrent();
    if (position !== count + current) {
      track.scrollLeft = cards[current].offsetLeft;
    }
    moveTo(count + current + direction, startedAt);
  }

  track.addEventListener('wheel', () => { autoStartedAt = undefined; }, { passive: true });
  track.addEventListener('scroll', () => {
    window.clearTimeout(rotationTimer);
    window.clearTimeout(settleTimer);
    updateCurrent();
    settleTimer = window.setTimeout(settle, 150);
  }, { passive: true });

  track.addEventListener('touchstart', () => {
    touching = true;
    schedule();
  }, { passive: true });
  function finishTouch() {
    touching = false;
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 150);
  }
  track.addEventListener('touchend', finishTouch);
  track.addEventListener('touchcancel', finishTouch);

  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  controls.querySelector('.sights-prev').addEventListener('click', () => step(-1));
  controls.querySelector('.sights-next').addEventListener('click', () => step(1));

  function updateHover(event) {
    if (event.pointerType === 'mouse') {
      hovered = event.type === 'pointerenter';
      schedule();
    }
  }
  section.addEventListener('pointerenter', updateHover);
  section.addEventListener('pointerleave', updateHover);
  section.addEventListener('focusin', schedule);
  section.addEventListener('focusout', () => window.setTimeout(schedule, 0));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', schedule);

  track.classList.add('is-interactive');
  track.scrollLeft = cards[0].offsetLeft;
  controls.hidden = false;
  schedule();
}

setupCardCarousel(document.querySelector('#sights'));
setupCardCarousel(document.querySelector('.brewery-scenes'));
