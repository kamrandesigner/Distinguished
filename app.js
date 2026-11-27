const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const searchForm = document.querySelector('.service-search');
const searchInput = document.getElementById('search');
const servicesSection = document.getElementById('services');
const serviceItems = [...servicesSection.querySelectorAll('[data-service]')];
const searchStatus = document.getElementById('search-status');
const navigation = document.getElementById('main-nav');

function filterServices(value) {
  const query = value.trim();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  let matches = 0;

  for (const item of serviceItems) {
    const name = item.dataset.service.toLowerCase();
    item.hidden = !terms.every(term => name.includes(term));
    if (!item.hidden) matches += 1;
  }

  searchStatus.hidden = !query;
  searchStatus.textContent = matches
    ? `${matches} ${matches === 1 ? 'category' : 'categories'} matching “${query}”`
    : `No categories match “${query}”.`;
}

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  searchInput.blur();
  filterServices(searchInput.value);
  servicesSection.scrollIntoView();
});

for (const link of document.querySelectorAll('[data-query]')) {
  link.addEventListener('click', () => {
    searchInput.value = link.dataset.query;
    filterServices(searchInput.value);
    if (navigation.classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance(navigation, { toggle: false }).hide();
    }
  });
}

document.getElementById('category').addEventListener('show.bs.modal', event => {
  document.getElementById('category-title').textContent =
    event.relatedTarget.closest('[data-service]').dataset.service;
});

document.getElementById('account').addEventListener('show.bs.modal', event => {
  const action = event.relatedTarget.dataset.account;
  document.getElementById('account-title').textContent = action;
  document.getElementById('account-description').textContent = action === 'Sign In'
    ? 'Account sign-in is coming soon.'
    : 'Agency listing submissions are coming soon.';
});

const statsList = document.querySelector('.stats-list');

function scrambleStats() {
  const stats = [...statsList.querySelectorAll('.stat-number')].map(element => ({
    element,
    final: element.textContent,
    digitCount: element.textContent.replace(/\D/g, '').length,
  }));
  const duration = 850;
  const updateInterval = 45;
  const start = performance.now();
  let lastUpdate = -Infinity;

  function update(now) {
    const elapsed = now - start;
    if (elapsed >= duration || reducedMotion.matches) {
      for (const { element, final } of stats) element.textContent = final;
      return;
    }

    if (elapsed - lastUpdate >= updateInterval) {
      for (const { element, final, digitCount } of stats) {
        const settled = Math.floor((elapsed / duration) * digitCount);
        let digit = 0;
        element.textContent = final.replace(/\d/g, value =>
          digit++ < settled ? value : String(Math.floor(Math.random() * 10))
        );
      }
      lastUpdate = elapsed;
    }

    requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || entry.intersectionRatio < .25) return;
    observer.disconnect();
    if (!reducedMotion.matches) scrambleStats();
  }, { threshold: .25 });
  observer.observe(statsList);
}

const testimonialSection = document.getElementById('testimonials');
const testimonialWindow = testimonialSection.querySelector('.testimonial-window');
const testimonialTrack = document.getElementById('testimonial-track');
const testimonialStatus = document.getElementById('testimonial-status');
let testimonialMoving = false;
let testimonialTouchStart;

function updateVisibleTestimonials() {
  const visibleCount = Number(getComputedStyle(testimonialSection).getPropertyValue('--testimonial-columns'));
  [...testimonialTrack.children].forEach((card, index) => {
    card.toggleAttribute('inert', index >= visibleCount);
  });
}

async function moveTestimonial(direction) {
  if (testimonialMoving) return;
  testimonialMoving = true;

  const first = testimonialTrack.firstElementChild;
  const last = testimonialTrack.lastElementChild;
  const step = first.nextElementSibling.getBoundingClientRect().left - first.getBoundingClientRect().left;
  const movingCard = direction > 0 ? first : last;
  const duplicate = movingCard.cloneNode(true);
  duplicate.inert = true;

  if (!reducedMotion.matches) {
    if (direction > 0) testimonialTrack.append(duplicate);
    else testimonialTrack.prepend(duplicate);

    const offset = `translateX(${-step}px)`;
    await testimonialTrack.animate(
      { transform: direction > 0 ? ['translateX(0)', offset] : [offset, 'translateX(0)'] },
      { duration: 320, easing: 'ease-out' }
    ).finished;
    duplicate.remove();
  }

  if (direction > 0) testimonialTrack.append(first);
  else testimonialTrack.prepend(last);
  updateVisibleTestimonials();
  testimonialStatus.textContent = `${testimonialTrack.querySelector('h3').textContent} is first in view.`;
  testimonialMoving = false;
}

testimonialSection.querySelector('.testimonial-previous').addEventListener('click', () => moveTestimonial(-1));
testimonialSection.querySelector('.testimonial-next').addEventListener('click', () => moveTestimonial(1));
testimonialSection.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveTestimonial(event.key === 'ArrowRight' ? 1 : -1);
});
testimonialWindow.addEventListener('touchstart', event => {
  testimonialTouchStart = event.touches.length === 1 ? event.touches[0] : undefined;
}, { passive: true });
testimonialWindow.addEventListener('touchend', event => {
  if (!testimonialTouchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - testimonialTouchStart.clientX;
  const dy = end.clientY - testimonialTouchStart.clientY;
  testimonialTouchStart = undefined;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) moveTestimonial(dx < 0 ? 1 : -1);
}, { passive: true });
testimonialWindow.addEventListener('touchcancel', () => {
  testimonialTouchStart = undefined;
}, { passive: true });
new ResizeObserver(updateVisibleTestimonials).observe(testimonialWindow);
updateVisibleTestimonials();
