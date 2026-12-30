/* Municipal Council Kangra — shared front-end behaviour
   Language toggle · mobile menu · hero carousel · gallery lightbox ·
   complaint form · portfolio & resume rendering */

(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currentLang = () => (root.lang === 'hi' ? 'hi' : 'en');
  const pick = (en, hi) => (currentLang() === 'hi' ? hi : en);

  /* ---------- English / Hindi toggle ---------- */

  const translated = Array.from(document.querySelectorAll('[data-hi]'));
  translated.forEach((el) => {
    el.dataset.en = el.textContent.trim();
    el.dataset.hi = el.dataset.hi.trim();
  });

  const langButtons = Array.from(new Set(document.querySelectorAll('#lang, .lang-toggle')));

  function applyLanguage(lang) {
    const next = lang === 'hi' ? 'hi' : 'en';
    translated.forEach((el) => {
      el.textContent = el.dataset[next] || el.dataset.en;
    });
    root.lang = next;
    langButtons.forEach((btn) => {
      btn.textContent = next === 'hi' ? 'English' : 'हिन्दी';
      btn.setAttribute('aria-label', next === 'hi' ? 'Switch to English' : 'हिन्दी में बदलें');
      btn.setAttribute('aria-pressed', String(next === 'hi'));
    });
    try {
      localStorage.setItem('lang', next);
    } catch (err) {
      /* storage can be unavailable in private mode */
    }
    document.dispatchEvent(new CustomEvent('languagechange', { detail: next }));
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLanguage(currentLang() === 'hi' ? 'en' : 'hi');
    });
  });

  let savedLang = 'en';
  try {
    savedLang = localStorage.getItem('lang') || 'en';
  } catch (err) {
    savedLang = 'en';
  }
  applyLanguage(savedLang);

  /* ---------- Mobile navigation ---------- */

  const menuToggle = document.getElementById('menuToggle');
  const menuList = document.getElementById('menuList');

  if (menuToggle && menuList) {
    const setMenu = (open) => {
      menuList.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      const icon = menuToggle.querySelector('i');
      if (icon) icon.className = open ? 'bi bi-x-lg' : 'bi bi-list';
    };

    menuToggle.addEventListener('click', () => {
      setMenu(!menuList.classList.contains('open'));
    });

    menuList.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.menu-inner')) setMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuList.classList.contains('open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960) setMenu(false);
    });
  }

  /* ---------- Hero carousel ---------- */

  const carousel = document.querySelector('[data-carousel]');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.carousel-item'));
    const dotsBox = carousel.querySelector('.carousel-dots');
    const prevBtn = carousel.querySelector('[data-carousel-prev]');
    const nextBtn = carousel.querySelector('[data-carousel-next]');
    let index = Math.max(0, slides.findIndex((s) => s.classList.contains('active')));
    let timer = null;
    let paused = false;

    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot';
      dot.setAttribute('aria-label', pick('Show slide ' + (i + 1), 'स्लाइड ' + (i + 1) + ' दिखाएँ'));
      dot.addEventListener('click', () => {
        go(i);
        restart();
      });
      if (dotsBox) dotsBox.append(dot);
      return dot;
    });

    function go(next) {
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });
      dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    }

    function restart() {
      window.clearInterval(timer);
      if (slides.length > 1 && !paused && !reduceMotion) {
        timer = window.setInterval(() => go(index + 1), 6500);
      }
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { go(index - 1); restart(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { go(index + 1); restart(); });

    carousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { go(index - 1); restart(); }
      if (event.key === 'ArrowRight') { go(index + 1); restart(); }
    });

    ['mouseenter', 'focusin'].forEach((name) =>
      carousel.addEventListener(name, () => { paused = true; window.clearInterval(timer); })
    );
    ['mouseleave', 'focusout'].forEach((name) =>
      carousel.addEventListener(name, () => { paused = false; restart(); })
    );
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) window.clearInterval(timer);
      else restart();
    });
    document.addEventListener('languagechange', () => {
      dots.forEach((dot, i) => dot.setAttribute('aria-label', pick('Show slide ' + (i + 1), 'स्लाइड ' + (i + 1) + ' दिखाएँ')));
    });

    go(index);
    restart();
  }

  /* ---------- Gallery lightbox ---------- */

  const lightbox = document.getElementById('lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    const lbImg = lightbox.querySelector('[data-lightbox-img]');
    const lbCaption = lightbox.querySelector('[data-lightbox-caption]');
    const closeBtn = lightbox.querySelector('[data-lightbox-close]');
    const prevBtn = lightbox.querySelector('[data-lightbox-prev]');
    const nextBtn = lightbox.querySelector('[data-lightbox-next]');
    let current = 0;
    let trigger = null;

    const visibleShots = () =>
      Array.from(document.querySelectorAll('.shot')).filter((b) => b.offsetParent !== null);

    function show(shots, i) {
      current = (i + shots.length) % shots.length;
      const shot = shots[current];
      lbImg.src = shot.dataset.img || '';
      lbImg.alt = shot.dataset.caption || shot.getAttribute('aria-label') || 'Gallery photo';
      lbCaption.textContent = shot.dataset.caption || '';
      if (shots.length < 2) {
        prevBtn.hidden = true;
        nextBtn.hidden = true;
      }
    }

    document.addEventListener('click', (event) => {
      const shot = event.target.closest('.shot');
      if (!shot) return;
      const shots = visibleShots();
      trigger = shot;
      show(shots, shots.indexOf(shot));
      lightbox.showModal();
      root.style.overflow = 'hidden';
    });

    const close = () => lightbox.close();
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (prevBtn) prevBtn.addEventListener('click', () => show(visibleShots(), current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => show(visibleShots(), current + 1));

    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(visibleShots(), current - 1);
      if (event.key === 'ArrowRight') show(visibleShots(), current + 1);
    });

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) close();
    });

    lightbox.addEventListener('close', () => {
      root.style.overflow = '';
      if (trigger) trigger.focus();
    });
  }

  /* ---------- Gallery filters (gallery.html) ---------- */

  const filterBar = document.querySelector('[data-gallery-filters]');
  if (filterBar) {
    const items = Array.from(document.querySelectorAll('.gallery-item'));
    const empty = document.querySelector('[data-gallery-empty]');

    filterBar.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-filter]');
      if (!btn) return;
      const filter = btn.dataset.filter;
      filterBar.querySelectorAll('[data-filter]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      let shown = 0;
      items.forEach((item) => {
        const match = filter === 'all' || item.dataset.category === filter;
        item.hidden = !match;
        if (match) shown += 1;
      });
      if (empty) empty.hidden = shown !== 0;
    });
  }

  /* ---------- Complaint form ---------- */

  const form = document.getElementById('complaint');
  if (form) {
    const msg = document.getElementById('msg');
    const card = form.closest('.form-card');
    const success = document.getElementById('complaintSuccess');
    const numberEl = document.getElementById('complaintNumber');
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitLabel = submitBtn ? submitBtn.querySelector('span') : null;

    const allowedTypes = ['Sanitation', 'Water', 'Street light', 'Road'];
    const requestedType = new URLSearchParams(window.location.search).get('type');
    if (requestedType && allowedTypes.includes(requestedType)) {
      const select = form.querySelector('select[name="type"]');
      if (select) select.value = requestedType;
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (msg) {
        msg.textContent = '';
        msg.classList.remove('is-error');
      }

      if (!form.reportValidity()) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        if (submitLabel) submitLabel.textContent = pick('Sending…', 'भेज रहे हैं…');
      }

      try {
        const response = await fetch('/api/complaint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        if (!response.ok) throw new Error('Request failed');
        const data = await response.json();

        if (success && card) {
          if (numberEl) numberEl.textContent = '#' + data.id;
          form.reset();
          card.hidden = true;
          success.hidden = false;
          success.focus();
        } else if (msg) {
          msg.textContent = pick('Complaint registered. Your complaint number is #' + data.id + '.', 'शिकायत दर्ज हो गई है। आपका शिकायत क्रमांक #' + data.id + ' है।');
        }
      } catch (err) {
        if (msg) {
          msg.textContent = pick(
            'Could not send the complaint. Check the details and try again.',
            'शिकायत नहीं भेजी जा सकी। विवरण जाँचकर फिर प्रयास करें।'
          );
          msg.classList.add('is-error');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitLabel) submitLabel.textContent = pick('Submit complaint', 'शिकायत जमा करें');
        }
      }
    });

    const again = document.getElementById('complaintAgain');
    if (again && success && card) {
      again.addEventListener('click', () => {
        success.hidden = true;
        card.hidden = false;
        const first = form.querySelector('input, select, textarea');
        if (first) first.focus();
      });
    }
  }

  /* ---------- Footer year ---------- */

  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Reveal on scroll ---------- */

  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.02 }
      );
      revealEls.forEach((el) => observer.observe(el));
    }
  }

  /* ---------- Print (resume) ---------- */

  document.querySelectorAll('[data-action="print"]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });
})();
