'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ===== Mobile menu ===== */
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.site-nav');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ===== Underline the menu link for the section on screen ===== */
const navLinks = [...nav.querySelectorAll('a:not(.button)')];
const navTargets = navLinks.map((link) => document.querySelector(link.getAttribute('href')));

function markCurrentLink() {
  const line = window.innerHeight * 0.35;
  let current = -1;
  navTargets.forEach((target, i) => {
    const box = target.getBoundingClientRect();
    if (box.top <= line && box.bottom > line) current = i;
  });
  navLinks.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markCurrentLink, { passive: true });
window.addEventListener('resize', markCurrentLink);
markCurrentLink();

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
    slider.classList.toggle('no-scroll', track.scrollWidth <= track.clientWidth + 5);
  };

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();
});

/* ===== FAQ: opening one answer closes the others ===== */
const faqItems = [...document.querySelectorAll('.faq details')];
faqItems.forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    faqItems.forEach((other) => { if (other !== item) other.open = false; });
  });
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
  link.addEventListener('click', () => {
    form.elements.service.value = link.dataset.service;
    checkField(form.elements.service);
  });
});

/* ===== Booking form: checks ===== */
const BOOKING_MONTHS_AHEAD = 3;
const formNote = document.querySelector('#form-note');
const submitButton = form.querySelector('[type="submit"]');

const toDateValue = (date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0'),
].join('-');

const firstDate = new Date();
const lastDate = new Date(firstDate.getFullYear(), firstDate.getMonth() + BOOKING_MONTHS_AHEAD, firstDate.getDate());
form.elements.date.min = toDateValue(firstDate);
form.elements.date.max = toDateValue(lastDate);

// Indian mobile: 10 digits starting 6 to 9, with or without 0, 91 or +91.
// Other countries: + and the country code, 8 to 15 digits in all.
function isPhoneNumber(value) {
  if (!/^[\d+\s().-]+$/.test(value)) return false;
  const number = value.replace(/[\s().-]/g, '');
  const indian = number.match(/^(?:\+91|91|0)?([6-9]\d{9})$/);
  if (indian) return !/^(\d)\1{9}$/.test(indian[1]);
  return !number.startsWith('+91') && /^\+[1-9]\d{7,14}$/.test(number) && !/^\+(\d)\1+$/.test(number);
}

// Each check returns the message to show, or an empty string when the field is fine
const checks = {
  name(input) {
    const value = input.value.trim();
    if (!value) return 'Enter your name.';
    return /\p{L}/u.test(value) && !/\d/.test(value) ? '' : 'Enter your name using letters only.';
  },
  phone(input) {
    const value = input.value.trim();
    if (!value) return 'Enter your phone number.';
    return isPhoneNumber(value) ? '' : 'Enter a 10-digit mobile number. Outside India, start with + and your country code.';
  },
  service: (input) => (input.value ? '' : 'Select a service.'),
  date(input) {
    if (input.validity.badInput) return 'Enter a complete date.';
    if (input.validity.rangeUnderflow) return 'Choose today or a later date.';
    if (input.validity.rangeOverflow) return `Choose a date within the next ${BOOKING_MONTHS_AHEAD} months.`;
    return '';
  },
  consent: (input) => (input.checked ? '' : 'Tick the box to agree before you book.'),
};
const checkedFields = Object.keys(checks).map((id) => form.elements[id]);

function checkField(input) {
  const error = checks[input.id](input);
  input.setAttribute('aria-invalid', String(Boolean(error)));
  document.getElementById(`${input.id}-error`).textContent = error;
  return !error;
}

// Showing an error moves the form down. Wait until a click has finished, so it still lands where it was aimed.
let pointerIsDown = false;
document.addEventListener('pointerdown', () => { pointerIsDown = true; }, true);
['pointerup', 'pointercancel'].forEach((type) => {
  document.addEventListener(type, () => { pointerIsDown = false; }, true);
});
function afterClick(action) {
  if (pointerIsDown) document.addEventListener('pointerup', () => setTimeout(action), { once: true });
  else setTimeout(action);
}

checkedFields.forEach((input) => {
  input.addEventListener('blur', () => {
    if (input.type !== 'checkbox' && input.value) afterClick(() => { if (input.value) checkField(input); });
  });
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true') checkField(input);
  });
});

/* ===== Booking form: sending =====
   Bookings go to the email address shown in the contact section, through formsubmit.co.
   The first booking sends a confirmation email to that address. Open it and confirm once. */
function showNote(text, type) {
  formNote.textContent = text;
  formNote.className = `form-note ${type}`.trim();
}

async function sendBooking(email, details) {
  const response = await fetch(`https://formsubmit.co/ajax/${email}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(details),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || String(result.success) !== 'true') {
    throw new Error(result.message || `Status ${response.status}`);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  const invalid = checkedFields.filter((input) => !checkField(input));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }

  const email = document.querySelector('#contact-email').textContent.trim();
  const { name, phone, service, date, message, _honey: trap } = form.elements;
  const booking = {
    Name: name.value.trim(),
    Phone: phone.value.trim(),
    Service: service.value,
    'Preferred date': date.value || 'Flexible',
    Message: message.value.trim() || 'None',
    Consent: 'Agreed to the privacy policy',
  };

  submitButton.disabled = true;
  showNote('Sending your booking…', '');
  try {
    await sendBooking(email, {
      ...booking,
      _subject: `New consultation booking: ${booking.Name}`,
      _template: 'table',
      _captcha: 'false',
      _honey: trap.value,
    });
    form.reset();
    showNote(`Thank you, ${booking.Name}. Your booking request has been sent. We will contact you on ${booking.Phone} to confirm.`, 'is-success');
  } catch (error) {
    // Keep what they typed, and offer to send the same details from their own email app
    console.error('Booking not sent:', error);
    const body = Object.entries(booking).map(([label, value]) => `${label}: ${value}`).join('\n');
    const link = document.createElement('a');
    link.href = `mailto:${email}?subject=${encodeURIComponent('Consultation booking')}&body=${encodeURIComponent(body)}`;
    link.textContent = 'send it from your email app';
    showNote('Your booking was not sent. Try again, or ', 'is-error');
    formNote.append(link, '.');
  } finally {
    submitButton.disabled = false;
  }
});

/* ===== Footer year ===== */
document.querySelector('#year').textContent = new Date().getFullYear();
