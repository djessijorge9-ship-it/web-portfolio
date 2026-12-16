'use strict';

// The full navigation stays visible if JavaScript is unavailable.
const menu = document.querySelector('#nav');
const toggle = document.querySelector('#toggle');
const smallScreen = window.matchMedia('(max-width: 768px)');
function setMenu(open) {
  toggle.hidden = !smallScreen.matches;
  toggle.setAttribute('aria-expanded', String(smallScreen.matches && open));
  menu.hidden = smallScreen.matches && !open;
}
document.documentElement.classList.add('enhanced');
setMenu(false);
smallScreen.addEventListener('change', () => setMenu(false));
toggle.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && smallScreen.matches && !menu.hidden) {
    setMenu(false);
    toggle.focus();
  }
});

// The filters and project cards use the same short category names.
const filters = document.querySelector('.filters');
const projects = document.querySelectorAll('#projects article');
filters.hidden = false;
filters.addEventListener('click', event => {
  const selected = event.target.closest('button[data-filter]');
  if (!selected) return;
  const category = selected.dataset.filter;
  let shown = 0;
  for (const card of projects) {
    card.hidden = category !== 'all' && !card.dataset.group.split(' ').includes(category);
    if (!card.hidden) shown++;
  }
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
  document.querySelector('#count').textContent = shown + (shown === 1 ? ' project shown' : ' projects shown');
});

// Native dialog handles focus containment and Escape. Standard links are the fallback.
const viewer = document.querySelector('#lightbox');
if (typeof viewer.showModal === 'function') {
  for (const link of document.querySelectorAll('.enlarge')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      const preview = link.querySelector('img');
      const image = viewer.querySelector('img');
      image.src = preview.src;
      image.alt = preview.alt;
      const card = link.closest('article');
      viewer.querySelector('h2').textContent = card.querySelector('h3').textContent;
      viewer.querySelector('p').textContent = card.querySelector('h3 + p').textContent;
      viewer.showModal();
    });
  }
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
}

// The form only copies text on request. No contact data is sent or stored.
const form = document.querySelector('#contact-form');
const fields = Array.from(form.querySelectorAll('input, textarea:not([readonly])'));
const feedback = document.querySelector('#feedback');
const manual = document.querySelector('#manual');
const draft = document.querySelector('#draft');
form.hidden = false;
form.noValidate = true;

function validate(field) {
  const value = field.value.trim();
  let problem = '';
  if (!value) {
    problem = {sender:'Enter your name.', reply:'Enter an email address.', message:'Write a message.'}[field.id];
  } else if (field.type === 'email' && field.validity.typeMismatch) {
    problem = 'Enter an email such as name@example.com.';
  }
  field.setAttribute('aria-invalid', String(Boolean(problem)));
  document.querySelector('#' + field.id + '-error').textContent = problem;
  return !problem;
}

for (const field of fields) {
  field.addEventListener('blur', () => validate(field));
  field.addEventListener('input', () => {
    feedback.textContent = '';
    manual.hidden = true;
    draft.value = '';
    if (field.hasAttribute('aria-invalid') || field.type === 'email') validate(field);
  });
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const invalid = fields.filter(field => !validate(field));
  if (invalid.length) {
    feedback.textContent = 'Check the highlighted fields before copying.';
    invalid[0].focus();
    return;
  }
  const [name, email, message] = fields.map(field => field.value.trim());
  const text = [message, '', name, email].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    manual.hidden = true;
    feedback.textContent = 'Copied. Open LinkedIn and paste the message to send it.';
  } catch {
    manual.hidden = false;
    draft.value = text;
    draft.focus();
    draft.select();
    feedback.textContent = 'Copy the selected text, then paste it into LinkedIn.';
  }
});
