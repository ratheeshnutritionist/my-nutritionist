'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ===== Mobile menu ===== */
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.site-nav');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
}
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ===== Hero slider ===== */
const HERO_SECONDS = 6;
const heroSlides = [...document.querySelectorAll('.hero-plate img')];
const heroControls = document.querySelector('.hero-controls');
const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
let heroIndex = 0;
let heroTimer = null;

const heroDots = heroSlides.map((slide, i) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'dot';
  dot.setAttribute('aria-label', `Show image ${i + 1} of ${heroSlides.length}`);
  dot.addEventListener('click', () => { playHero(false); showHero(i); });
  heroControls.append(dot);
  return dot;
});
const heroToggle = document.createElement('button');
heroToggle.type = 'button';
heroToggle.addEventListener('click', () => playHero(heroTimer === null));
heroControls.append(heroToggle);

function showHero(next) {
  heroSlides.forEach((slide, i) => {
    slide.classList.toggle('is-leaving', i === heroIndex && i !== next);
    slide.classList.toggle('is-active', i === next);
    slide.setAttribute('aria-hidden', String(i !== next));
    heroDots[i].setAttribute('aria-current', String(i === next));
  });
  heroIndex = next;
}
function playHero(play) {
  clearInterval(heroTimer);
  heroTimer = play
    ? setInterval(() => showHero((heroIndex + 1) % heroSlides.length), HERO_SECONDS * 1000)
    : null;
  heroToggle.innerHTML = play ? PAUSE_ICON : PLAY_ICON;
  heroToggle.setAttribute('aria-label', play ? 'Pause slideshow' : 'Play slideshow');
}
showHero(0);
playHero(!reducedMotion.matches);

/* ===== Gallery and testimonial sliders (swipe, arrow buttons or arrow keys) ===== */
document.querySelectorAll('[data-slider]').forEach((slider) => {
  const track = slider.querySelector('[data-track]');
  const prev = slider.querySelector('[data-prev]');
  const next = slider.querySelector('[data-next]');
  const slides = [...track.children];

  // Scroll position at which each slide sits at the left edge
  const stops = () => {
    const max = track.scrollWidth - track.clientWidth;
    return slides.map((slide) => Math.min(slide.offsetLeft - slides[0].offsetLeft, max));
  };
  const go = (direction) => {
    const now = track.scrollLeft;
    const target = direction > 0
      ? stops().find((x) => x > now + 5)
      : stops().reverse().find((x) => x < now - 5);
    if (target !== undefined) {
      track.scrollTo({ left: target, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  };
  const update = () => {
    prev.disabled = track.scrollLeft < 5;
    next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 5;
  };

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();
});

/* ===== Condition search ===== */
const searchField = document.querySelector('.condition-search');
const searchInput = document.querySelector('#condition-search');
const searchStatus = document.querySelector('.condition-status');
const conditions = [...document.querySelectorAll('.condition-list details')].map((element) => ({
  element,
  text: `${element.textContent} ${element.dataset.keywords}`.toLowerCase(),
}));

searchField.hidden = false;
searchInput.addEventListener('input', () => {
  const words = searchInput.value.toLowerCase().split(/[\s,]+/).filter(Boolean);
  let shown = 0;
  conditions.forEach(({ element, text }) => {
    const match = words.every((word) => text.includes(word));
    element.hidden = !match;
    if (match) shown += 1;
  });
  if (!words.length) searchStatus.textContent = '';
  else if (shown) searchStatus.textContent = `${shown} ${shown === 1 ? 'area matches' : 'areas match'} your search.`;
  else searchStatus.textContent = 'No match found. Try another word, or book a consultation and describe your concern.';
});

/* ===== "Book" links choose that service in the form ===== */
const form = document.querySelector('#booking');
document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => { form.elements.service.value = link.dataset.service; });
});

/* ===== Booking form: opens an email with the details filled in ===== */
const formNote = document.querySelector('#form-note');
const today = new Date();
form.elements.date.min = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0'),
].join('-');

function checkField(input) {
  const valid = input.checkValidity() && !(input.required && !input.value.trim());
  input.setAttribute('aria-invalid', String(!valid));
  document.getElementById(`${input.id}-error`).textContent = valid ? '' : input.dataset.error;
  return valid;
}
const checkedFields = [...form.querySelectorAll('[data-error]')];
checkedFields.forEach((input) => input.addEventListener('input', () => {
  if (input.getAttribute('aria-invalid') === 'true') checkField(input);
}));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const invalid = checkedFields.filter((input) => !checkField(input));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }

  const email = document.querySelector('#contact-email').textContent.trim();
  if (!email.includes('@')) {
    formNote.textContent = 'Booking is not set up yet. Add your email address in index.html to turn it on.';
    return;
  }

  const { name, phone, service, date, message } = form.elements;
  const body = [
    `Name: ${name.value.trim()}`,
    `Phone: ${phone.value.trim()}`,
    `Service: ${service.value}`,
    `Preferred date: ${date.value || 'Flexible'}`,
    '',
    message.value.trim(),
  ].join('\n');
  window.location.href = `mailto:${email}?subject=${encodeURIComponent('Consultation booking')}&body=${encodeURIComponent(body)}`;
  formNote.textContent = `Your email app should now be open. Press send there to finish booking. If nothing opened, write to ${email}.`;
});

/* ===== Footer year ===== */
document.querySelector('#year').textContent = new Date().getFullYear();
