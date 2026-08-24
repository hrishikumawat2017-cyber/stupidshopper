/**
 * js/app.js
 * Veshaa – Application Entry Point & Data Fetch Logic
 */

import { renderProductGrid, renderSkeletons, renderAbout, renderFooter } from './render.js';
import {
  initNavbar,
  initNavSearch,
  initModal,
  initFilters,
  initHeroScroll,
  initSignupForm,
  initScrollReveal,
} from './interactions.js';

/* ─── DOM References ─────────────────────────────────────── */
const productGrid = document.getElementById('product-grid');

/* ─── Fetch JSON Helper ──────────────────────────────────── */
async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  return response.json();
}

/* ─── Bootstrap Application ─────────────────────────────── */
async function init() {
  // Show skeletons while loading
  renderSkeletons(productGrid, 8);

  try {
    // Load both data files in parallel
    const [inventory, company] = await Promise.all([
      fetchJSON('./data/inventory.json'),
      fetchJSON('./data/company.json'),
    ]);

    /* --- Render About & Footer from company.json --- */
    renderAbout(company);
    renderFooter(company);

    /* --- Render product grid initially --- */
    renderProductGrid(inventory, productGrid);

    /* --- Wire up interactions --- */
    initNavbar();
    initHeroScroll();
    initModal(inventory);
    initScrollReveal();
    initSignupForm();

    // Filters return a sync function to update the search input from the navbar
    const syncNavSearch = initFilters(inventory, (filtered) => {
      renderProductGrid(filtered, productGrid);
      // Re-init modal with the current full list so it can always find a product by id
      initModal(inventory);
    });

    // Navbar search syncs to catalog filter
    initNavSearch(syncNavSearch);

  } catch (err) {
    console.error('Veshaa App Error:', err);
    productGrid.innerHTML = `
      <div class="no-results">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p>Oops! Something went wrong.</p>
        <span>Please run this project via a local server (Live Server / python -m http.server).</span>
      </div>`;
  }
}

/* ─── Start ──────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);
