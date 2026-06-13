/* ================================================
   MaterialBase – Main Application
   Search by Material #, Description, or Barcode
   ================================================ */

(function () {
  'use strict';

  // ── State ────────────────────────────────────────
  let materials   = [];
  let filtered    = [];
  let displayed   = 0;
  let activeFilter = 'all';
  let searchQuery  = '';
  let debounceTimer;
  let selectedMaterial = null;

  const PAGE_SIZE = 30;

  // ── DOM refs ─────────────────────────────────────
  const $ = id => document.getElementById(id);

  const els = {
    searchInput:   $('searchInput'),
    clearBtn:      $('clearBtn'),
    filterTabs:    $('filterTabs'),
    statusText:    $('statusText'),
    resultCount:   $('resultCount'),
    resultsGrid:   $('resultsGrid'),
    emptyState:    $('emptyState'),
    noResults:     $('noResults'),
    noResultsDesc: $('noResultsDesc'),
    loadMoreWrap:  $('loadMoreWrap'),
    loadMoreBtn:   $('loadMoreBtn'),
    loadMoreLabel: $('loadMoreLabel'),
    totalBadge:    $('totalBadge'),
    modalOverlay:  $('modalOverlay'),
    modalBody:     $('modalBody'),
    modalTitle:    $('modalTitle'),
    modalClose:    $('modalClose'),
    modalCloseBtn: $('modalCloseBtn'),
    copyBtn:       $('copyBtn'),
    toast:         $('toast'),
    loadingOverlay:$('loadingOverlay'),
  };

  // ── Boot ─────────────────────────────────────────
  async function init() {
    try {
      const res  = await fetch('data/materials.json');
      materials  = await res.json();
      els.totalBadge.textContent = `${materials.length.toLocaleString()} Materials`;
      els.statusText.textContent = `Database loaded — ${materials.length.toLocaleString()} records ready`;
    } catch (e) {
      els.statusText.textContent = 'Error loading data. Ensure materials.json is present.';
    } finally {
      els.loadingOverlay.classList.add('hidden');
    }

    bindEvents();
  }

  // ── Event Binding ────────────────────────────────
  function bindEvents() {
    els.searchInput.addEventListener('input', onSearchInput);
    els.searchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') clearSearch();
    });

    els.clearBtn.addEventListener('click', clearSearch);

    els.filterTabs.addEventListener('click', e => {
      const tab = e.target.closest('[data-filter]');
      if (!tab) return;
      activeFilter = tab.dataset.filter;
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      if (searchQuery) runSearch();
    });

    els.loadMoreBtn.addEventListener('click', renderMore);

    els.modalClose.addEventListener('click', closeModal);
    els.modalCloseBtn.addEventListener('click', closeModal);
    els.modalOverlay.addEventListener('click', e => {
      if (e.target === els.modalOverlay) closeModal();
    });
    els.copyBtn.addEventListener('click', copyDetails);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // ── Search ───────────────────────────────────────
  function onSearchInput() {
    const val = els.searchInput.value.trim();
    els.clearBtn.classList.toggle('visible', val.length > 0);
    searchQuery = val;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (val.length < 2) {
        showEmptyState();
      } else {
        runSearch();
      }
    }, 220);
  }

  function runSearch() {
    const q = normalize(searchQuery);

    filtered = materials.filter(m => {
      switch (activeFilter) {
        case 'material':    return normalize(m.material).includes(q);
        case 'description': return normalize(m.description).includes(q);
        case 'barcode':     return normalize(m.barcode).includes(q);
        default:
          return normalize(m.material).includes(q)
              || normalize(m.description).includes(q)
              || normalize(m.barcode).includes(q);
      }
    });

    // Sort: exact matches first
    filtered.sort((a, b) => {
      const exactA = scoreMatch(a, q);
      const exactB = scoreMatch(b, q);
      return exactB - exactA;
    });

    displayed = 0;
    els.resultsGrid.innerHTML = '';
    updateStatus();

    if (filtered.length === 0) {
      showNoResults();
    } else {
      els.emptyState.style.display = 'none';
      els.noResults.style.display  = 'none';
      renderMore();
    }
  }

  function scoreMatch(m, q) {
    let score = 0;
    if (normalize(m.material) === q)    score += 100;
    if (normalize(m.barcode) === q)     score += 90;
    if (normalize(m.material).startsWith(q)) score += 50;
    if (normalize(m.barcode).startsWith(q))  score += 40;
    if (normalize(m.description).startsWith(q)) score += 20;
    return score;
  }

  function normalize(str) {
    return String(str || '').toLowerCase().trim();
  }

  // ── Render ───────────────────────────────────────
  function renderMore() {
    const batch = filtered.slice(displayed, displayed + PAGE_SIZE);
    batch.forEach(m => {
      const card = buildCard(m);
      els.resultsGrid.appendChild(card);
    });
    displayed += batch.length;

    const remaining = filtered.length - displayed;
    if (remaining > 0) {
      els.loadMoreWrap.style.display = 'block';
      els.loadMoreLabel.textContent  = `Show ${Math.min(remaining, PAGE_SIZE)} more (${remaining} remaining)`;
    } else {
      els.loadMoreWrap.style.display = 'none';
    }
  }

  function buildCard(m) {
    const card = document.createElement('div');
    card.className = 'material-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');

    const descHighlighted = highlight(m.description, searchQuery);
    const matHighlighted  = highlight(m.material,    searchQuery);
    const bcHighlighted   = highlight(m.barcode,     searchQuery);

    card.innerHTML = `
      <div class="card-header">
        <span class="material-num">${matHighlighted}</span>
        <svg class="card-arrow" width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M5 9h8M9 5l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <p class="card-description">${descHighlighted || '<span style="color:var(--gray-400);font-style:italic;font-weight:400">No description</span>'}</p>
      <div class="card-barcode-row">
        <span class="barcode-label">EAN/UPC</span>
        <span class="barcode-value">${bcHighlighted || '—'}</span>
      </div>
    `;

    const open = () => openModal(m);
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

    return card;
  }

  function highlight(text, query) {
    if (!text || !query || query.length < 2) return escapeHtml(text || '');
    const escaped = escapeHtml(text);
    const safeQ   = escapeRegex(query);
    return escaped.replace(new RegExp(`(${safeQ})`, 'gi'), '<mark>$1</mark>');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ── Status ───────────────────────────────────────
  function updateStatus() {
    if (searchQuery.length < 2) {
      els.statusText.textContent = 'Ready — enter a search term above';
      els.resultCount.textContent = '';
      return;
    }
    const n = filtered.length;
    els.statusText.textContent = n === 0
      ? `No results for "${searchQuery}"`
      : `Showing results for "${searchQuery}"`;
    els.resultCount.textContent = n === 0 ? '' : `${n.toLocaleString()} found`;
  }

  // ── State helpers ────────────────────────────────
  function showEmptyState() {
    els.resultsGrid.innerHTML    = '';
    els.emptyState.style.display = 'block';
    els.noResults.style.display  = 'none';
    els.loadMoreWrap.style.display = 'none';
    updateStatus();
  }

  function showNoResults() {
    els.emptyState.style.display   = 'none';
    els.noResults.style.display    = 'block';
    els.loadMoreWrap.style.display = 'none';
    const filter = activeFilter === 'all' ? 'any field' : activeFilter;
    els.noResultsDesc.textContent  = `No materials matched "${searchQuery}" in ${filter}. Try adjusting your search or filter.`;
    updateStatus();
  }

  function clearSearch() {
    els.searchInput.value = '';
    searchQuery = '';
    els.clearBtn.classList.remove('visible');
    showEmptyState();
    els.searchInput.focus();
  }

  // ── Modal ────────────────────────────────────────
  function openModal(m) {
    selectedMaterial = m;
    els.modalTitle.textContent = m.description || 'Material Details';

    els.modalBody.innerHTML = `
      <div class="detail-field">
        <div class="detail-label">Material Number</div>
        <div class="detail-value mono">${escapeHtml(m.material)}</div>
      </div>
      <div class="detail-field">
        <div class="detail-label">Material Description</div>
        <div class="detail-value">${escapeHtml(m.description) || '<span style="color:var(--gray-400);font-style:italic">Not available</span>'}</div>
      </div>
      <div class="detail-field">
        <div class="detail-label">EAN / UPC Barcode</div>
        <div class="detail-value barcode-big">${escapeHtml(m.barcode) || '—'}</div>
      </div>
    `;

    els.modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => els.modalClose.focus(), 100);
  }

  function closeModal() {
    els.modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
    selectedMaterial = null;
  }

  // ── Copy ─────────────────────────────────────────
  function copyDetails() {
    if (!selectedMaterial) return;
    const m = selectedMaterial;
    const text = [
      `Material Number: ${m.material}`,
      `Description:     ${m.description || 'N/A'}`,
      `EAN/UPC Barcode: ${m.barcode || 'N/A'}`,
    ].join('\n');

    navigator.clipboard.writeText(text).then(() => {
      showToast('Details copied to clipboard');
    }).catch(() => {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Details copied!');
    });
  }

  // ── Toast ────────────────────────────────────────
  let toastTimer;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2500);
  }

  // ── Start ────────────────────────────────────────
  init();

})();
