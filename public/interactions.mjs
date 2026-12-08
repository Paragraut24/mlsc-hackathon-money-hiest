document.documentElement.classList.add('js');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('.hero,.scene')];
const clamp = (value) => Math.min(1, Math.max(0, value));
let pending = false;
function paintScroll() {
  pending = false;
  if (motion.matches) return;
  for (const scene of scenes) {
    const rect = scene.getBoundingClientRect();
    const entrance = scene.previousElementSibling.getBoundingClientRect().top;
    if (rect.bottom > 0 && rect.top < innerHeight && entrance > -rect.height * 1.25) {
      scene.style.setProperty('--zoom', 1 + clamp(-entrance / rect.height) * 0.42);
    }
  }
}
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paintScroll);
  }
}
if (scenes.length) {
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
  addEventListener('pageshow', schedule);
  schedule();
}

const form = document.querySelector('.paper-form');
if (form) {
  const params = new URLSearchParams(location.search);
  for (const field of form.querySelectorAll('select')) {
    const value = params.get(field.name);
    if ([...field.options].some((opt) => opt.value === value)) field.value = value;
  }
  let requestId = crypto.randomUUID();
  form.addEventListener('input', () => {
    requestId = crypto.randomUUID();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    if (button.disabled) return;
    const status = form.querySelector('.feedback');
    const fields = [...form.querySelectorAll('input,select,textarea')];
    button.disabled = true;
    status.classList.remove('error');
    status.textContent = 'Sending…';
    try {
      const payload = Object.fromEntries(new FormData(form));
      for (const field of fields) field.disabled = true;
      const response = await fetch('/api/' + form.dataset.kind, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, requestId }),
      });
      if (!response.headers.get('content-type')?.includes('application/json'))
        throw new Error(
          'The organizer desk is unavailable. Your entries are still here. Please try again.',
        );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      status.textContent = data.message;
      form.reset();
      requestId = crypto.randomUUID();
    } catch (error) {
      status.classList.add('error');
      status.textContent =
        error instanceof TypeError
          ? 'Connection interrupted. Your entries are still here. Please try again.'
          : error.message;
    } finally {
      for (const field of fields) field.disabled = false;
      button.disabled = false;
    }
  });
}
