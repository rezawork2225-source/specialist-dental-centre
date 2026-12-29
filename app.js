/* ==========================================================================
   Specialist Dental Centre (Since 1983) — Interactive Behavior
   ========================================================================== */

(function () {
  'use strict';

  const CLINIC_PHONE = '919920407651';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header Scroll & Active Nav ---------- */
  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);

  function updateScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 20);
    const pos = window.scrollY + 130;
    let activeId = '';
    for (const sec of sections) {
      if (sec.offsetTop <= pos) activeId = sec.id;
    }
    for (const link of navLinks) {
      link.classList.toggle('is-active', link.getAttribute('href').slice(1) === activeId);
    }
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  /* ---------- Mobile Menu ---------- */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  menuToggle?.addEventListener('click', () => setMenu(!mobileNav.classList.contains('is-open')));
  mobileNav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileNav?.classList.contains('is-open')) {
      setMenu(false);
      menuToggle?.focus();
    }
  });

  /* ---------- Live Clinic Status (IST) ---------- */
  const statusBadge = document.getElementById('live-status');
  const statusText = document.getElementById('live-status-text');

  function updateClinicStatus() {
    if (!statusBadge || !statusText) return;
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date());

      const h = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
      const m = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
      const mins = h * 60 + m;

      // Daily: 11:00-15:00 (660-900), 18:00-22:30 (1080-1350)
      let isOpen = false;
      let label = '11 AM–3 PM & 6–10:30 PM';

      if (mins >= 660 && mins < 900) {
        isOpen = true;
        label = 'Open now · Closes 3:00 PM';
      } else if (mins >= 1080 && mins < 1350) {
        isOpen = true;
        label = 'Open now · Closes 10:30 PM';
      } else if (mins < 660) {
        label = 'Opens today at 11:00 AM';
      } else if (mins >= 900 && mins < 1080) {
        label = 'Afternoon break · Opens 6:00 PM';
      } else {
        label = 'Opens tomorrow at 11:00 AM';
      }

      statusBadge.classList.toggle('is-closed', !isOpen);
      statusText.textContent = label;
    } catch {
      statusText.textContent = '11 AM–3 PM & 6–10:30 PM';
    }
  }
  updateClinicStatus();
  setInterval(updateClinicStatus, 60000);

  /* ---------- Accessible Treatment Tabs ---------- */
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tab, moveFocus = false) {
    const targetId = tab.getAttribute('aria-controls');
    tabs.forEach((t) => {
      const sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.setAttribute('tabindex', sel ? '0' : '-1');
    });
    panels.forEach((p) => p.classList.toggle('is-active', p.id === targetId));
    if (moveFocus) tab.focus();
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next !== null) {
        e.preventDefault();
        activateTab(tabs[next], true);
      }
    });
  });

  const treatmentSelect = document.getElementById('patient-treatment');
  document.querySelectorAll('[data-treatment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-treatment');
      if (treatmentSelect && val) treatmentSelect.value = val;
    });
  });

  /* ---------- Accessible Reviews Carousel ---------- */
  const carousel = document.getElementById('reviews-carousel');
  const slides = Array.from(document.querySelectorAll('.carousel-slide'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const toggleBtn = document.getElementById('carousel-toggle');
  const toggleIcon = document.getElementById('carousel-toggle-icon');
  const statusEl = document.getElementById('carousel-status');

  if (carousel && slides.length > 0) {
    let idx = 0;
    let paused = prefersReducedMotion;
    let timer = null;

    const show = (n) => {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      if (statusEl) statusEl.textContent = `Review ${idx + 1} of ${slides.length}`;
    };

    const syncToggle = () => {
      if (!toggleBtn || !toggleIcon) return;
      toggleBtn.setAttribute('aria-pressed', String(paused));
      toggleBtn.setAttribute('aria-label', paused ? 'Resume auto-rotation' : 'Pause auto-rotation');
      toggleIcon.innerHTML = paused
        ? '<polygon points="5 3 19 12 5 21 5 3"></polygon>'
        : '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    };

    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const start = () => { stop(); if (!paused && !prefersReducedMotion) timer = setInterval(() => show(idx + 1), 6500); };

    prevBtn?.addEventListener('click', () => { show(idx - 1); start(); });
    nextBtn?.addEventListener('click', () => { show(idx + 1); start(); });
    toggleBtn?.addEventListener('click', () => { paused = !paused; syncToggle(); paused ? stop() : start(); });
    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);
    carousel.addEventListener('focusin', stop);
    carousel.addEventListener('focusout', start);

    syncToggle();
    show(0);
    start();
  }

  /* ---------- Booking Form -> WhatsApp ---------- */
  const form = document.getElementById('booking-form');
  const dateInput = document.getElementById('patient-day');
  const feedback = document.getElementById('form-feedback');

  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    if (!dateInput.value) dateInput.value = today;
  }

  function setError(id, errId, msg) {
    const el = document.getElementById(id);
    const err = document.getElementById(errId);
    if (err) err.textContent = msg;
    el?.closest('.form-field')?.classList.toggle('has-error', Boolean(msg));
    return Boolean(msg);
  }

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('patient-name').value.trim();
    const phone = document.getElementById('patient-phone').value.trim();
    const treatment = document.getElementById('patient-treatment').value;
    const date = document.getElementById('patient-day').value;
    const slot = document.getElementById('patient-slot').value;
    const notes = document.getElementById('patient-notes').value.trim();

    let bad = false;
    bad = setError('patient-name', 'error-name', name.length < 2 ? 'Please enter your name.' : '') || bad;
    bad = setError('patient-phone', 'error-phone', phone.replace(/\D/g, '').length < 10 ? 'Please enter a valid 10-digit phone number.' : '') || bad;
    bad = setError('patient-treatment', 'error-treatment', !treatment ? 'Please select a service.' : '') || bad;
    bad = setError('patient-day', 'error-date', !date ? 'Please choose a preferred date.' : '') || bad;

    if (bad) {
      form.querySelector('.has-error input, .has-error select')?.focus();
      return;
    }

    const lines = [
      'Hello Specialist Dental Centre (Since 1983),',
      'I would like to request an appointment:',
      `• Name: ${name}`,
      `• Phone: ${phone}`,
      `• Service: ${treatment}`,
      `• Date: ${date}`,
      `• Session: ${slot}`,
    ];
    if (notes) lines.push(`• Notes: ${notes}`);

    const waUrl = `https://wa.me/${CLINIC_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
    if (feedback) {
      feedback.className = 'form-feedback is-success';
      feedback.innerHTML =
        `Thank you, <strong>${name.replace(/[<>]/g, '')}</strong>. ` +
        `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="font-weight:700;text-decoration:underline;color:inherit;">Open WhatsApp to send now</a> ` +
        `or call us at <strong>+91 99204 07651</strong>.`;
    }
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  });
})();
