/**
 * js/interactions.js
 * Veshaa – Modal, Filters, Navbar, Sign-up Form, Toast, Scroll
 */

import { renderModalContent } from './render.js';

/* ═══════════════════════════════════════════════════════════
   NAVBAR – scroll shadow + mobile hamburger
   ═══════════════════════════════════════════════════════════ */
export function initNavbar() {
  const navbar    = document.getElementById('navbar');
  const hamburger = document.getElementById('nav-hamburger');
  const navLinks  = document.getElementById('nav-links');

  // Scroll shadow
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  // Mobile toggle
  hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', open);
  });

  // Close on nav link click
  navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.setAttribute('aria-expanded', false);
    });
  });

  // Active link on scroll
  const sections = document.querySelectorAll('section[id], #catalog');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        const active = navLinks.querySelector(`[href="#${entry.target.id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(s => observer.observe(s));
}

/* ═══════════════════════════════════════════════════════════
   NAVBAR SEARCH – sync with catalog search
   ═══════════════════════════════════════════════════════════ */
export function initNavSearch(onSearch) {
  const navInput = document.getElementById('nav-search-input');
  navInput.addEventListener('input', () => {
    onSearch(navInput.value);
  });
}

/* ═══════════════════════════════════════════════════════════
   QUICK VIEW MODAL
   ═══════════════════════════════════════════════════════════ */
let allProducts = [];

export function initModal(products) {
  allProducts = products;
  const overlay   = document.getElementById('modal-overlay');
  const closeBtn  = document.getElementById('modal-close');

  // Delegate click on product cards
  document.getElementById('product-grid').addEventListener('click', openModalFromCard);
  document.getElementById('product-grid').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') openModalFromCard(e);
  });

  // Close buttons
  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  // ESC key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

function openModalFromCard(e) {
  const card = e.target.closest('.product-card');
  if (!card) return;
  const product = allProducts.find(p => p.id === card.dataset.id);
  if (!product) return;
  openModal(product);
}

function openModal(product) {
  const overlay = document.getElementById('modal-overlay');
  const modal   = overlay.querySelector('.modal');
  renderModalContent(product, modal);
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  // Focus modal for a11y
  modal.focus();
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.remove('open');
  document.body.style.overflow = '';
}

/* ═══════════════════════════════════════════════════════════
   FILTERS (search + size + fabric)
   ═══════════════════════════════════════════════════════════ */
export function initFilters(products, onFilter) {
  const searchInput  = document.getElementById('filter-search');
  const sizeSelect   = document.getElementById('filter-size');
  const fabricSelect = document.getElementById('filter-fabric');
  const resultCount  = document.getElementById('filter-results');

  // Populate size options
  const sizes = [...new Set(products.flatMap(p => p.sizes))].sort();
  sizes.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    sizeSelect.appendChild(opt);
  });

  // Populate fabric options
  const fabrics = [...new Set(products.map(p => p.fabricType))].sort();
  fabrics.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f;
    opt.textContent = f;
    fabricSelect.appendChild(opt);
  });

  function applyFilters() {
    const query  = searchInput.value.toLowerCase().trim();
    const size   = sizeSelect.value;
    const fabric = fabricSelect.value;

    const filtered = products.filter(p => {
      const matchSearch = !query ||
        p.name.toLowerCase().includes(query) ||
        p.productCode.toLowerCase().includes(query) ||
        p.fabricType.toLowerCase().includes(query) ||
        p.shortDescription.toLowerCase().includes(query);
      const matchSize   = !size   || p.sizes.includes(size);
      const matchFabric = !fabric || p.fabricType === fabric;
      return matchSearch && matchSize && matchFabric;
    });

    resultCount.textContent = `${filtered.length} of ${products.length} items`;
    onFilter(filtered);
  }

  searchInput.addEventListener('input',  applyFilters);
  sizeSelect.addEventListener('change',  applyFilters);
  fabricSelect.addEventListener('change', applyFilters);

  // Initial count
  resultCount.textContent = `${products.length} items`;

  // Expose reset for nav search sync
  return function syncSearch(val) {
    searchInput.value = val;
    applyFilters();
  };
}

/* ═══════════════════════════════════════════════════════════
   SMOOTH SCROLL for "Browse Collection" hero button
   ═══════════════════════════════════════════════════════════ */
export function initHeroScroll() {
  document.getElementById('btn-browse')?.addEventListener('click', () => {
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('btn-about')?.addEventListener('click', () => {
    document.getElementById('about').scrollIntoView({ behavior: 'smooth' });
  });
}

/* ═══════════════════════════════════════════════════════════
   SIGN-UP FORM – validation + toast
   ═══════════════════════════════════════════════════════════ */
export function initSignupForm() {
  const form      = document.getElementById('signup-form');
  const nameInput = document.getElementById('signup-name');
  const emailInput= document.getElementById('signup-email');
  const nameErr   = document.getElementById('name-error');
  const emailErr  = document.getElementById('email-error');

  function validateName(val) {
    if (!val.trim()) { nameErr.textContent = 'Please enter your name.'; return false; }
    if (val.trim().length < 2) { nameErr.textContent = 'Name must be at least 2 characters.'; return false; }
    return true;
  }

  function validateEmail(val) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!val.trim()) { emailErr.textContent = 'Please enter your email address.'; return false; }
    if (!re.test(val)) { emailErr.textContent = 'Please enter a valid email address.'; return false; }
    return true;
  }

  // Live validation feedback
  nameInput.addEventListener('blur', () => {
    const ok = validateName(nameInput.value);
    nameErr.classList.toggle('visible', !ok);
    nameInput.classList.toggle('error', !ok);
    if (ok) { nameErr.classList.remove('visible'); nameInput.classList.remove('error'); }
  });

  emailInput.addEventListener('blur', () => {
    const ok = validateEmail(emailInput.value);
    emailErr.classList.toggle('visible', !ok);
    emailInput.classList.toggle('error', !ok);
    if (ok) { emailErr.classList.remove('visible'); emailInput.classList.remove('error'); }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameOk  = validateName(nameInput.value);
    const emailOk = validateEmail(emailInput.value);

    nameErr.classList.toggle('visible', !nameOk);
    nameInput.classList.toggle('error', !nameOk);
    emailErr.classList.toggle('visible', !emailOk);
    emailInput.classList.toggle('error', !emailOk);

    if (!nameOk || !emailOk) return;

    // Success
    form.reset();
    showToast(
      'Welcome to Paridhan!',
      `You've been added to our exclusive list, ${nameInput.value.split(' ')[0] || 'dear friend'}.`
    );
  });
}

/* ═══════════════════════════════════════════════════════════
   TOAST NOTIFICATION
   ═══════════════════════════════════════════════════════════ */
export function showToast(title, message) {
  const toast     = document.getElementById('toast');
  const toastTitle= document.getElementById('toast-title');
  const toastMsg  = document.getElementById('toast-msg');

  toastTitle.textContent = title;
  toastMsg.textContent   = message;

  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4500);
}

/* ═══════════════════════════════════════════════════════════
   SCROLL-REVEAL (Intersection Observer)
   ═══════════════════════════════════════════════════════════ */
export function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(28px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
}
