/* VELOCITY MOTORS — Main Application Logic (Vanilla JS ES6+) */
(function () {
  'use strict';

  const FALLBACK_IMAGE = 'assets/images/fallback-car.svg';
  const PAGE_SIZE = 12;

  const cars = Array.isArray(window.VELOCITY_CARS) ? window.VELOCITY_CARS : [];
  const translations = window.VELOCITY_TRANSLATIONS || {};

  // Safe localStorage helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota issues
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPrice(amount) {
    return '$' + Number(amount || 0).toLocaleString('en-US');
  }

  // Application State
  const state = {
    lang: localStorage.getItem('vm_lang') || 'uz',
    theme: localStorage.getItem('vm_theme') || 'dark',
    favorites: loadJSON('vm_favorites', []),
    cart: loadJSON('vm_cart', []),
    orders: loadJSON('vm_orders', []),
    compare: loadJSON('vm_compare', []),
    views: loadJSON('vm_views', {}),
    activePill: 'all',
    currentPage: 1,
    heroIndex: 0,
    heroPaused: false,
    promoIndex: 0,
    aiHistory: [],
    aiFocusedCarId: null,
    aiAvailable: null
  };

  // DOM Elements
  const el = {
    preloader: document.getElementById('pagePreloader'),
    offlineBanner: document.getElementById('offlineBanner'),
    siteHeader: document.getElementById('siteHeader'),
    langToggleBtn: document.getElementById('langToggleBtn'),
    langMenu: document.getElementById('langMenu'),
    currentLangCode: document.getElementById('currentLangCode'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    hamburgerBtn: document.getElementById('hamburgerBtn'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    closeDrawerBtn: document.getElementById('closeDrawerBtn'),
    navSearchBtn: document.getElementById('navSearchBtn'),
    navFavBtn: document.getElementById('navFavBtn'),
    navCartBtn: document.getElementById('navCartBtn'),
    navProfileBtn: document.getElementById('navProfileBtn'),
    favBadgeCount: document.getElementById('favBadgeCount'),
    cartBadgeCount: document.getElementById('cartBadgeCount'),
    heroStage: document.getElementById('heroStage'),
    heroTrack: document.getElementById('heroTrack'),
    heroDots: document.getElementById('heroDots'),
    heroPrev: document.getElementById('heroPrev'),
    heroNext: document.getElementById('heroNext'),
    promoTrack: document.getElementById('promoTrack'),
    promoPrev: document.getElementById('promoPrev'),
    promoNext: document.getElementById('promoNext'),
    brandsGrid: document.getElementById('brandsGrid'),
    searchInput: document.getElementById('searchInput'),
    filterGroup: document.getElementById('filterGroup'),
    filterBrand: document.getElementById('filterBrand'),
    filterBody: document.getElementById('filterBody'),
    filterFuel: document.getElementById('filterFuel'),
    filterCondition: document.getElementById('filterCondition'),
    filterYearMin: document.getElementById('filterYearMin'),
    filterYearMax: document.getElementById('filterYearMax'),
    filterMaxPrice: document.getElementById('filterMaxPrice'),
    filterMinHp: document.getElementById('filterMinHp'),
    sortSelect: document.getElementById('sortSelect'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    categoryPills: document.getElementById('categoryPills'),
    resultsCountVal: document.getElementById('resultsCountVal'),
    catalogGrid: document.getElementById('catalogGrid'),
    catalogPagination: document.getElementById('catalogPagination'),
    limitedGrid: document.getElementById('limitedGrid'),
    electricGrid: document.getElementById('electricGrid'),
    compareContainer: document.getElementById('compareContainer'),
    clearCompareBtn: document.getElementById('clearCompareBtn'),
    aiStatusPill: document.getElementById('aiStatusPill'),
    aiStatusNote: document.getElementById('aiStatusNote'),
    aiPromptsList: document.getElementById('aiPromptsList'),
    aiMessages: document.getElementById('aiMessages'),
    aiForm: document.getElementById('aiForm'),
    aiInput: document.getElementById('aiInput'),
    orderForm: document.getElementById('orderForm'),
    orderName: document.getElementById('orderName'),
    orderPhone: document.getElementById('orderPhone'),
    orderCarSelect: document.getElementById('orderCarSelect'),
    orderNote: document.getElementById('orderNote'),
    orderFeedback: document.getElementById('orderFeedback'),
    detailModal: document.getElementById('detailModal'),
    detailModalBody: document.getElementById('detailModalBody'),
    closeDetailModal: document.getElementById('closeDetailModal'),
    utilityModal: document.getElementById('utilityModal'),
    utilityModalTitle: document.getElementById('utilityModalTitle'),
    utilityModalBody: document.getElementById('utilityModalBody'),
    closeUtilityModal: document.getElementById('closeUtilityModal'),
    backToTopBtn: document.getElementById('backToTopBtn'),
    toastContainer: document.getElementById('toastContainer'),
    notFoundSection: document.getElementById('notFoundSection'),
    backHomeBtn: document.getElementById('backHomeBtn')
  };

  function t(key) {
    const dict = translations[state.lang] || translations.uz || {};
    return dict[key] || (translations.en && translations.en[key]) || key;
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  // Theme management
  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('vm_theme', state.theme);
  }

  // Language management
  function applyTranslations() {
    document.documentElement.lang = state.lang;
    el.currentLangCode.textContent = state.lang.toUpperCase();

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) node.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
      const key = node.getAttribute('data-i18n-placeholder');
      if (key) node.setAttribute('placeholder', t(key));
    });

    el.langMenu.querySelectorAll('button[data-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });

    renderAiPrompts();
    renderPromoCarousel();
    renderCatalog();
    renderLimitedSection();
    renderElectricSection();
    renderComparison();
    updateAiStatusUI();
  }

  // Image handling with skeleton + fallback
  window.__vmImgLoaded = function (img) {
    const wrap = img.closest('.car-card__media');
    if (wrap) wrap.classList.remove('is-loading');
  };

  window.__vmImgError = function (img) {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = '1';
    img.src = FALLBACK_IMAGE;
    const wrap = img.closest('.car-card__media');
    if (wrap) wrap.classList.remove('is-loading');
  };

  function getCarById(id) {
    return cars.find((c) => c.id === id) || null;
  }

  function updateBadges() {
    const favCount = state.favorites.length;
    const cartCount = state.cart.length + state.orders.length;
    el.favBadgeCount.textContent = String(favCount);
    el.favBadgeCount.setAttribute('data-count', String(favCount));
    el.cartBadgeCount.textContent = String(cartCount);
    el.cartBadgeCount.setAttribute('data-count', String(cartCount));
  }

  // Populate Filter Dropdowns & Order Select
  function populateSelectOptions() {
    const brands = [...new Set(cars.map((c) => c.brand))].sort();
    const bodies = [...new Set(cars.map((c) => c.bodyType))].sort();
    const fuels = [...new Set(cars.map((c) => c.fuelType))].sort();

    brands.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      el.filterBrand.appendChild(opt);
    });

    bodies.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      el.filterBody.appendChild(opt);
    });

    fuels.forEach((f) => {
      const opt = document.createElement('option');
      opt.value = f;
      opt.textContent = f;
      el.filterFuel.appendChild(opt);
    });

    // Order car select grouped by brand/category
    const sortedForOrder = [...cars].sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
    el.orderCarSelect.innerHTML = `<option value="">-- ${escapeHtml(t('lblSelectCar'))} --</option>` +
      sortedForOrder
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.brand)} ${escapeHtml(c.model)} (${c.year}) — ${formatPrice(c.price)}</option>`)
        .join('');
  }

  // Hero Carousel
  const heroSlides = [
    getCarById('lim-bugatti-chiron-ss300-2021'),
    getCarById('lambo-revuelto-2025'),
    getCarById('ferrari-sf90-stradale-2024'),
    getCarById('bmw-m5-g90-2025'),
    getCarById('mb-amg-gt63-c192-2025'),
    getCarById('ev-porsche-taycan-gt-2025')
  ].filter(Boolean);

  function renderHeroCarousel() {
    el.heroTrack.innerHTML = heroSlides
      .map(
        (car) => `
        <div class="hero-stage__slide" data-car-id="${escapeHtml(car.id)}">
          <img src="${escapeHtml(car.image)}" alt="${escapeHtml(car.brand + ' ' + car.model)}" referrerpolicy="no-referrer" onerror="window.__vmImgError(this)" />
          <div class="hero-stage__caption">
            <div>
              <h3>${escapeHtml(car.brand)} ${escapeHtml(car.model)}</h3>
              <p>${car.year} • ${escapeHtml(car.engine)} • ${car.horsepower} HP</p>
            </div>
            <div class="hero-stage__price">${formatPrice(car.price)}</div>
          </div>
        </div>`
      )
      .join('');

    el.heroDots.innerHTML = heroSlides
      .map((_, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-hero-dot="${i}" aria-label="Slide ${i + 1}"></button>`)
      .join('');

    el.heroTrack.querySelectorAll('.hero-stage__slide').forEach((slide) => {
      slide.addEventListener('click', () => openDetailModal(slide.dataset.carId));
    });

    el.heroDots.querySelectorAll('button').forEach((dot) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        goToHeroSlide(Number(dot.dataset.heroDot));
      });
    });
  }

  function goToHeroSlide(index) {
    if (!heroSlides.length) return;
    state.heroIndex = (index + heroSlides.length) % heroSlides.length;
    el.heroTrack.style.transform = `translateX(-${state.heroIndex * 100}%)`;
    el.heroDots.querySelectorAll('button').forEach((d, i) => d.classList.toggle('active', i === state.heroIndex));
  }

  // Promo Carousel
  function renderPromoCarousel() {
    const promos = [
      { labelKey: 'promoWeek', car: getCarById('bmw-m5-g90-2025'), group: 'bmw' },
      { labelKey: 'promoNew', car: getCarById('lambo-temerario-2025'), group: 'lamborghini' },
      { labelKey: 'promoLimited', car: getCarById('lim-koenigsegg-jesko-2024'), group: 'limited' },
      { labelKey: 'promoSpecial', car: getCarById('uz-chevrolet-onix-2025'), group: 'uzbekistan' },
      { labelKey: 'promoEV', car: getCarById('ev-lucid-air-sapphire-2025'), group: 'electric' }
    ].filter((p) => p.car);

    el.promoTrack.innerHTML = promos
      .map(
        (p) => `
        <div class="promo-carousel__slide">
          <div>
            <span class="badge badge--gold" style="margin-bottom:12px;">${escapeHtml(t(p.labelKey))}</span>
            <h3 style="font-family:var(--font-display); font-size:clamp(1.5rem, 2.5vw, 2.2rem); margin:0 0 10px;">
              ${escapeHtml(p.car.brand)} ${escapeHtml(p.car.model)} (${p.car.year})
            </h3>
            <p style="color:var(--text-secondary); margin:0 0 18px;">
              ${escapeHtml(p.car.engine)} • ${p.car.horsepower} HP • 0–100: ${p.car.accel0100}s • ${formatPrice(p.car.price)}
            </p>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="button" class="btn btn--gold" data-open-car="${escapeHtml(p.car.id)}">${escapeHtml(t('btnDetails'))}</button>
              <button type="button" class="btn btn--outline" data-filter-group="${escapeHtml(p.group)}">${escapeHtml(t('promoBtn'))}</button>
            </div>
          </div>
          <img src="${escapeHtml(p.car.image)}" alt="${escapeHtml(p.car.brand + ' ' + p.car.model)}" loading="lazy" referrerpolicy="no-referrer" onerror="window.__vmImgError(this)" />
        </div>`
      )
      .join('');

    el.promoTrack.querySelectorAll('[data-open-car]').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.openCar));
    });
    el.promoTrack.querySelectorAll('[data-filter-group]').forEach((btn) => {
      btn.addEventListener('click', () => jumpToGroup(btn.dataset.filterGroup));
    });
  }

  function goToPromoSlide(index) {
    const count = el.promoTrack.children.length || 1;
    state.promoIndex = (index + count) % count;
    el.promoTrack.style.transform = `translateX(-${state.promoIndex * 100}%)`;
  }

  // Brand Showrooms Grid
  function renderBrandShowrooms() {
    const tiles = [
      { group: 'bmw', title: 'BMW', count: '50 Models', desc: 'M Series, 3/5/7 Series, X-Line & Classics' },
      { group: 'mercedes', title: 'Mercedes-Benz', count: '50 Models', desc: 'AMG, Maybach, S-Class, G-Class & Coupes' },
      { group: 'lamborghini', title: 'Lamborghini', count: '50 Models', desc: 'Revuelto, Temerario, Aventador, Huracán & Heritage' },
      { group: 'ferrari', title: 'Ferrari', count: '50 Models', desc: 'SF90, 296 GTB, Purosangue, Daytona SP3 & Icons' },
      { group: 'uzbekistan', title: 'O‘zbekiston Bozor', count: '15 Models', desc: 'Cobalt, Onix, Tracker, Malibu XL, Tahoe & more' },
      { group: 'limited', title: 'Limited Edition', count: '5 Hypercars', desc: 'Bugatti, Koenigsegg, Pagani, Porsche 918, Valkyrie' },
      { group: 'electric', title: 'Electric Vehicles', count: '20 EVs', desc: 'Tesla, Porsche Taycan, Lucid, BYD, Rimac, Zeekr' },
      { group: 'new-arrivals', title: '2025 New Arrivals', count: 'Flagships', desc: 'Latest 2025 showroom releases across all marques' }
    ];

    el.brandsGrid.innerHTML = tiles
      .map(
        (tile) => `
        <button type="button" class="brand-tile" data-jump-group="${tile.group}">
          <strong>${escapeHtml(tile.title)}</strong>
          <span>${escapeHtml(tile.count)}</span>
          <p>${escapeHtml(tile.desc)}</p>
        </button>`
      )
      .join('');

    el.brandsGrid.querySelectorAll('[data-jump-group]').forEach((btn) => {
      btn.addEventListener('click', () => jumpToGroup(btn.dataset.jumpGroup));
    });
  }

  function jumpToGroup(group) {
    resetFilters(false);
    if (group === 'new-arrivals' || group === 'most-viewed') {
      state.activePill = group;
    } else {
      state.activePill = group;
      el.filterGroup.value = group;
    }
    syncPills();
    state.currentPage = 1;
    renderCatalog();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  }

  // Filtering Logic
  function getFilteredCars() {
    const q = el.searchInput.value.trim().toLowerCase();
    const group = el.filterGroup.value;
    const brand = el.filterBrand.value;
    const body = el.filterBody.value;
    const fuel = el.filterFuel.value;
    const cond = el.filterCondition.value;
    const minY = Number(el.filterYearMin.value) || 0;
    const maxY = Number(el.filterYearMax.value) || 9999;
    const maxP = Number(el.filterMaxPrice.value) || 0;
    const minHp = Number(el.filterMinHp.value) || 0;
    const sort = el.sortSelect.value;

    let result = cars.filter((c) => {
      if (state.activePill === 'new-arrivals' && c.year < 2025) return false;
      if (group !== 'all' && c.catalogGroup !== group) return false;
      if (brand !== 'all' && c.brand !== brand) return false;
      if (body !== 'all' && c.bodyType !== body) return false;
      if (fuel !== 'all' && c.fuelType !== fuel) return false;
      if (cond !== 'all' && c.condition !== cond) return false;
      if (minY && c.year < minY) return false;
      if (maxY < 9999 && c.year > maxY) return false;
      if (maxP > 0 && c.price > maxP) return false;
      if (minHp > 0 && c.horsepower < minHp) return false;
      if (q) {
        const hay = `${c.brand} ${c.model} ${c.year} ${c.engine} ${c.bodyType} ${c.fuelType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.activePill === 'most-viewed') {
      result.sort((a, b) => (state.views[b.id] || 0) - (state.views[a.id] || 0) || b.horsepower - a.horsepower);
    }

    if (sort === 'price-asc') result.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') result.sort((a, b) => b.price - a.price);
    else if (sort === 'year-desc') result.sort((a, b) => b.year - a.year || b.horsepower - a.horsepower);
    else if (sort === 'hp-desc') result.sort((a, b) => b.horsepower - a.horsepower);

    return result;
  }

  function createCarCardHtml(car, isLimitedHighlight = false) {
    const isFav = state.favorites.includes(car.id);
    const isCmp = state.compare.includes(car.id);
    const isEV = car.fuelType === 'Electric';
    const isLimited = car.catalogGroup === 'limited' || isLimitedHighlight;

    const powerBadge = isEV
      ? `<span class="badge badge--electric">${car.batteryKwh} kWh • ${car.rangeKm} km</span>`
      : `<span class="badge badge--dark">${car.year}</span>`;

    const secondBadge = isLimited
      ? `<span class="badge badge--gold">${escapeHtml(car.limitedNote || 'LIMITED')}</span>`
      : car.condition === 'Used'
      ? `<span class="badge badge--used">${escapeHtml(t('optUsed'))}</span>`
      : `<span class="badge badge--gold">${escapeHtml(t('optNew'))}</span>`;

    const specLine = isEV
      ? `<span>🔋 ${car.batteryKwh} kWh (${car.rangeKm} km)</span><span>⚡ ${escapeHtml(car.charging)}</span>`
      : `<span>⚙️ ${escapeHtml(car.engine)}</span><span>🏁 ${car.horsepower} HP</span>`;

    const thirdSpec = car.condition === 'Used'
      ? `<span>🛣️ ${Number(car.mileage).toLocaleString()} km</span>`
      : `<span>🚀 0–100: ${car.accel0100}s</span>`;

    return `
      <article class="car-card ${isLimited ? 'car-card--limited' : ''}" data-car-card="${escapeHtml(car.id)}">
        <div class="car-card__media is-loading" data-action="detail" data-id="${escapeHtml(car.id)}">
          <div class="car-card__badges">${secondBadge}${powerBadge}</div>
          <img
            src="${escapeHtml(car.image)}"
            alt="${escapeHtml(car.brand + ' ' + car.model + ' ' + car.year)}"
            loading="lazy"
            referrerpolicy="no-referrer"
            onload="window.__vmImgLoaded(this)"
            onerror="window.__vmImgError(this)"
          />
        </div>
        <div class="car-card__body">
          <div class="car-card__top">
            <div>
              <div class="car-card__brand">${escapeHtml(car.brand)}</div>
              <h3 class="car-card__title" data-action="detail" data-id="${escapeHtml(car.id)}">${escapeHtml(car.model)}</h3>
            </div>
            <div class="car-card__price">${formatPrice(car.price)}</div>
          </div>
          <div class="car-card__specs">
            ${specLine}
            ${thirdSpec}
            <span>🛞 ${escapeHtml(car.drivetrain)} • ${escapeHtml(car.bodyType)}</span>
          </div>
          <div class="car-card__actions">
            <button type="button" class="btn btn--gold btn--sm" data-action="detail" data-id="${escapeHtml(car.id)}">${escapeHtml(t('btnDetails'))}</button>
            <button type="button" class="btn btn--outline btn--sm" data-action="order" data-id="${escapeHtml(car.id)}">${escapeHtml(t('btnOrder'))}</button>
            <button type="button" class="btn btn--ghost btn--sm ${isCmp ? 'is-active' : ''}" data-action="compare" data-id="${escapeHtml(car.id)}">
              ${escapeHtml(isCmp ? t('btnCompared') : t('btnCompare'))}
            </button>
            <button type="button" class="btn btn--ghost btn--sm ${isFav ? 'is-active' : ''}" data-action="fav" data-id="${escapeHtml(car.id)}">
              ${isFav ? '♥' : '♡'} ${escapeHtml(isFav ? t('btnFaved') : t('btnFav'))}
            </button>
          </div>
        </div>
      </article>`;
  }

  function attachCardHandlers(container) {
    container.querySelectorAll('[data-action]').forEach((node) => {
      node.addEventListener('click', () => {
        const id = node.dataset.id;
        const action = node.dataset.action;
        if (action === 'detail') openDetailModal(id);
        else if (action === 'order') startOrderForCar(id);
        else if (action === 'compare') toggleCompare(id);
        else if (action === 'fav') toggleFavorite(id);
      });
    });
  }

  function renderCatalog() {
    const filtered = getFilteredCars();
    el.resultsCountVal.textContent = String(filtered.length);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.currentPage > totalPages) state.currentPage = totalPages;

    if (!filtered.length) {
      el.catalogGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3 style="margin:0 0 8px; font-family:var(--font-display);">${escapeHtml(t('emptyResultsTitle'))}</h3>
          <p style="margin:0 0 16px; color:var(--text-muted);">${escapeHtml(t('emptyResultsDesc'))}</p>
          <button type="button" class="btn btn--gold btn--sm" id="emptyResetBtn">${escapeHtml(t('clearFilters'))}</button>
        </div>`;
      el.catalogPagination.innerHTML = '';
      const emptyBtn = document.getElementById('emptyResetBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', () => resetFilters(true));
      return;
    }

    const start = (state.currentPage - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);
    el.catalogGrid.innerHTML = pageItems.map((car) => createCarCardHtml(car)).join('');
    attachCardHandlers(el.catalogGrid);
    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    if (totalPages <= 1) {
      el.catalogPagination.innerHTML = '';
      return;
    }

    const buttons = [];
    buttons.push(`<button type="button" class="page-btn" ${state.currentPage === 1 ? 'disabled' : ''} data-page="${state.currentPage - 1}">&#10094;</button>`);

    const maxButtons = 7;
    let startPage = Math.max(1, state.currentPage - 3);
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);
    if (endPage - startPage + 1 < maxButtons) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }

    for (let p = startPage; p <= endPage; p++) {
      buttons.push(`<button type="button" class="page-btn ${p === state.currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`);
    }

    buttons.push(`<button type="button" class="page-btn" ${state.currentPage === totalPages ? 'disabled' : ''} data-page="${state.currentPage + 1}">&#10095;</button>`);
    el.catalogPagination.innerHTML = buttons.join('');

    el.catalogPagination.querySelectorAll('button[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.currentPage = Number(btn.dataset.page);
        renderCatalog();
        document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function renderLimitedSection() {
    const limited = cars.filter((c) => c.catalogGroup === 'limited');
    el.limitedGrid.innerHTML = limited.map((c) => createCarCardHtml(c, true)).join('');
    attachCardHandlers(el.limitedGrid);
  }

  function renderElectricSection() {
    const evs = cars.filter((c) => c.catalogGroup === 'electric');
    el.electricGrid.innerHTML = evs.map((c) => createCarCardHtml(c)).join('');
    attachCardHandlers(el.electricGrid);
  }

  function syncPills() {
    el.categoryPills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pill === state.activePill);
    });
  }

  function resetFilters(rerender = true) {
    el.searchInput.value = '';
    el.filterGroup.value = 'all';
    el.filterBrand.value = 'all';
    el.filterBody.value = 'all';
    el.filterFuel.value = 'all';
    el.filterCondition.value = 'all';
    el.filterYearMin.value = '';
    el.filterYearMax.value = '';
    el.filterMaxPrice.value = '';
    el.filterMinHp.value = '';
    el.sortSelect.value = 'default';
    state.activePill = 'all';
    state.currentPage = 1;
    syncPills();
    if (rerender) renderCatalog();
  }

  // Favorites, Compare, Cart & Detail Modals
  function toggleFavorite(id) {
    const idx = state.favorites.indexOf(id);
    if (idx === -1) state.favorites.push(id);
    else state.favorites.splice(idx, 1);
    saveJSON('vm_favorites', state.favorites);
    updateBadges();
    renderCatalog();
    renderLimitedSection();
    renderElectricSection();
    showToast(idx === -1 ? '★ Added to favorites' : 'Removed from favorites');
  }

  function toggleCompare(id) {
    const idx = state.compare.indexOf(id);
    if (idx !== -1) {
      state.compare.splice(idx, 1);
    } else {
      if (state.compare.length >= 4) {
        showToast('Maximum 4 cars can be compared at once.');
        return;
      }
      state.compare.push(id);
    }
    saveJSON('vm_compare', state.compare);
    renderCatalog();
    renderLimitedSection();
    renderElectricSection();
    renderComparison();
    if (state.compare.length >= 2) {
      showToast(`Compare list: ${state.compare.length} vehicles ready.`);
    }
  }

  function renderComparison() {
    const selected = state.compare.map(getCarById).filter(Boolean);
    if (selected.length < 2) {
      el.compareContainer.innerHTML = `<div class="empty-state"><p style="margin:0; color:var(--text-muted);">${escapeHtml(t('compareEmpty'))}</p></div>`;
      return;
    }

    const minPrice = Math.min(...selected.map((c) => c.price));
    const maxHp = Math.max(...selected.map((c) => c.horsepower));
    const maxSpeed = Math.max(...selected.map((c) => c.topSpeed));
    const bestAccel = Math.min(...selected.map((c) => c.accel0100));
    const anyEv = selected.some((c) => c.batteryKwh > 0);
    const maxRange = Math.max(...selected.map((c) => c.rangeKm || 0));

    const headerCols = selected
      .map(
        (c) => `
        <td>
          <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.brand + ' ' + c.model)}" style="width:160px; aspect-ratio:16/10; object-fit:cover; border-radius:10px; display:block; margin-bottom:8px;" referrerpolicy="no-referrer" onerror="window.__vmImgError(this)" />
          <strong>${escapeHtml(c.brand)} ${escapeHtml(c.model)}</strong><br/>
          <button type="button" class="btn btn--ghost btn--sm" style="margin-top:6px;" data-remove-cmp="${escapeHtml(c.id)}">&times;</button>
        </td>`
      )
      .join('');

    const rows = [
      { label: 'Price', cells: selected.map((c) => ({ val: formatPrice(c.price), best: c.price === minPrice })) },
      { label: 'Year', cells: selected.map((c) => ({ val: String(c.year), best: false })) },
      { label: 'Engine / Motor', cells: selected.map((c) => ({ val: escapeHtml(c.engine), best: false })) },
      { label: 'Horsepower', cells: selected.map((c) => ({ val: `${c.horsepower} HP`, best: c.horsepower === maxHp })) },
      { label: 'Top Speed', cells: selected.map((c) => ({ val: `${c.topSpeed} km/h`, best: c.topSpeed === maxSpeed })) },
      { label: '0–100 km/h', cells: selected.map((c) => ({ val: `${c.accel0100} s`, best: c.accel0100 === bestAccel })) },
      { label: 'Consumption', cells: selected.map((c) => ({ val: escapeHtml(c.consumption), best: false })) },
      ...(anyEv
        ? [
            { label: 'Battery Capacity', cells: selected.map((c) => ({ val: c.batteryKwh ? `${c.batteryKwh} kWh` : '—', best: false })) },
            { label: 'Electric Range', cells: selected.map((c) => ({ val: c.rangeKm ? `${c.rangeKm} km` : '—', best: c.rangeKm > 0 && c.rangeKm === maxRange })) }
          ]
        : []),
      { label: 'Drivetrain', cells: selected.map((c) => ({ val: escapeHtml(c.drivetrain), best: false })) },
      { label: 'Body Type', cells: selected.map((c) => ({ val: escapeHtml(c.bodyType), best: false })) },
      { label: 'Dimensions', cells: selected.map((c) => ({ val: escapeHtml(c.dimensions), best: false })) }
    ];

    const bodyRowsHtml = rows
      .map(
        (r) => `
        <tr>
          <th>${escapeHtml(r.label)}</th>
          ${r.cells.map((cell) => `<td class="${cell.best ? 'is-best' : ''}">${cell.val}</td>`).join('')}
        </tr>`
      )
      .join('');

    el.compareContainer.innerHTML = `
      <div class="compare-wrapper">
        <table class="compare-table">
          <thead><tr><th>Vehicle</th>${headerCols}</tr></thead>
          <tbody>${bodyRowsHtml}</tbody>
        </table>
      </div>`;

    el.compareContainer.querySelectorAll('[data-remove-cmp]').forEach((btn) => {
      btn.addEventListener('click', () => toggleCompare(btn.dataset.removeCmp));
    });
  }

  function startOrderForCar(id) {
    const car = getCarById(id);
    if (!car) return;
    if (!state.cart.includes(id)) {
      state.cart.push(id);
      saveJSON('vm_cart', state.cart);
      updateBadges();
    }
    el.orderCarSelect.value = id;
    closeModals();
    document.getElementById('order-section').scrollIntoView({ behavior: 'smooth' });
    el.orderName.focus();
    showToast(`${car.brand} ${car.model} added to reservation form.`);
  }

  function openDetailModal(id) {
    const car = getCarById(id);
    if (!car) return;

    state.views[id] = (state.views[id] || 0) + 1;
    saveJSON('vm_views', state.views);

    const galleryImgs = [car.image, car.image, FALLBACK_IMAGE];
    const prosHtml = (car.pros || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('');
    const consHtml = (car.cons || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('');

    el.detailModalBody.innerHTML = `
      <div class="detail-grid">
        <div>
          <img id="detailMainImg" src="${escapeHtml(car.image)}" alt="${escapeHtml(car.brand + ' ' + car.model)}" style="width:100%; aspect-ratio:16/10; object-fit:cover; border-radius:16px;" referrerpolicy="no-referrer" onerror="window.__vmImgError(this)" />
          <div class="detail-gallery-thumbs">
            ${galleryImgs
              .map(
                (src, idx) => `<img src="${escapeHtml(src)}" class="${idx === 0 ? 'active' : ''}" alt="${escapeHtml(car.model)} view ${idx + 1}" referrerpolicy="no-referrer" data-thumb-src="${escapeHtml(src)}" onerror="window.__vmImgError(this)" />`
              )
              .join('')}
          </div>
        </div>
        <div>
          <span class="car-card__brand">${escapeHtml(car.brand)} • ${car.year}</span>
          <h2 id="detailModalTitle" style="font-family:var(--font-display); margin:4px 0 8px; font-size:1.9rem;">${escapeHtml(car.model)}</h2>
          <div style="font-size:1.55rem; font-weight:800; color:var(--accent-gold); margin-bottom:14px;">${formatPrice(car.price)}</div>
          <p style="font-size:0.86rem; color:var(--text-secondary); margin:0 0 14px;">
            ${escapeHtml(car.condition)}${car.mileage ? ` • ${Number(car.mileage).toLocaleString()} km` : ''} • ${escapeHtml(car.transmission)} • ${escapeHtml(car.drivetrain)}
          </p>
          <h4 style="margin:0 0 8px;">${escapeHtml(t('specsTitle'))}</h4>
          <div class="car-card__specs" style="margin-top:0;">
            <span>⚙️ ${escapeHtml(car.engine)}</span>
            <span>🏁 ${car.horsepower} HP</span>
            <span>🚀 0–100: ${car.accel0100}s</span>
            <span>🏎️ Top: ${car.topSpeed} km/h</span>
            <span>⛽ ${escapeHtml(car.consumption)}</span>
            <span>📐 ${escapeHtml(car.dimensions)}</span>
            ${car.batteryKwh ? `<span>🔋 ${car.batteryKwh} kWh (${car.rangeKm} km)</span><span>⚡ ${escapeHtml(car.charging)}</span>` : ''}
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px; font-size:0.82rem;">
            <div><strong style="color:var(--accent-emerald);">${escapeHtml(t('prosTitle'))}</strong><ul style="padding-left:16px; margin:6px 0 0;">${prosHtml}</ul></div>
            <div><strong style="color:var(--accent-gold);">${escapeHtml(t('consTitle'))}</strong><ul style="padding-left:16px; margin:6px 0 0;">${consHtml}</ul></div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn--gold" id="modalOrderBtn">${escapeHtml(t('btnOrder'))}</button>
            <button type="button" class="btn btn--outline" id="modalCompareBtn">${escapeHtml(t('btnCompare'))}</button>
            <button type="button" class="btn btn--ghost" id="modalAskAiBtn">${escapeHtml(t('btnAskAI'))}</button>
          </div>
        </div>
      </div>`;

    el.detailModalBody.querySelectorAll('[data-thumb-src]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        document.getElementById('detailMainImg').src = thumb.dataset.thumbSrc;
        el.detailModalBody.querySelectorAll('[data-thumb-src]').forEach((n) => n.classList.remove('active'));
        thumb.classList.add('active');
      });
    });

    document.getElementById('modalOrderBtn').addEventListener('click', () => startOrderForCar(car.id));
    document.getElementById('modalCompareBtn').addEventListener('click', () => toggleCompare(car.id));
    document.getElementById('modalAskAiBtn').addEventListener('click', () => {
      state.aiFocusedCarId = car.id;
      closeModals();
      document.getElementById('ai-seller').scrollIntoView({ behavior: 'smooth' });
      el.aiInput.value = `${car.brand} ${car.model} (${car.year}) haqida batafsil maslahat bering`;
      el.aiInput.focus();
    });

    el.detailModal.classList.add('open');
  }

  function openUtilityModal(mode) {
    if (mode === 'favorites') {
      el.utilityModalTitle.textContent = t('favTitle');
      const favCars = state.favorites.map(getCarById).filter(Boolean);
      if (!favCars.length) {
        el.utilityModalBody.innerHTML = `<div class="empty-state"><p style="margin:0; color:var(--text-muted);">No saved favorites yet.</p></div>`;
      } else {
        el.utilityModalBody.innerHTML = favCars
          .map(
            (c) => `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:14px; padding:12px 0; border-bottom:1px solid var(--border-subtle);">
              <div style="display:flex; align-items:center; gap:12px;">
                <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.model)}" style="width:86px; aspect-ratio:16/10; object-fit:cover; border-radius:8px;" referrerpolicy="no-referrer" onerror="window.__vmImgError(this)" />
                <div><strong>${escapeHtml(c.brand)} ${escapeHtml(c.model)}</strong><div style="font-size:0.84rem; color:var(--accent-gold);">${formatPrice(c.price)}</div></div>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn--gold btn--sm" data-util-order="${escapeHtml(c.id)}">${escapeHtml(t('btnOrder'))}</button>
                <button type="button" class="btn btn--ghost btn--sm" data-util-unfav="${escapeHtml(c.id)}">&times;</button>
              </div>
            </div>`
          )
          .join('');
        el.utilityModalBody.querySelectorAll('[data-util-order]').forEach((b) => b.addEventListener('click', () => startOrderForCar(b.dataset.utilOrder)));
        el.utilityModalBody.querySelectorAll('[data-util-unfav]').forEach((b) =>
          b.addEventListener('click', () => {
            toggleFavorite(b.dataset.utilUnfav);
            openUtilityModal('favorites');
          })
        );
      }
    } else if (mode === 'cart') {
      el.utilityModalTitle.textContent = t('cartTitle');
      const cartCars = state.cart.map(getCarById).filter(Boolean);
      const ordersHtml = state.orders.length
        ? state.orders
            .map(
              (o) => `
              <div style="padding:12px; border-radius:12px; background:var(--bg-surface); border:1px solid var(--border-gold); margin-bottom:10px;">
                <strong>${escapeHtml(o.orderId)} — ${escapeHtml(o.carName)}</strong>
                <div style="font-size:0.84rem; color:var(--text-secondary);">${escapeHtml(o.customerName)} • ${escapeHtml(o.phone)} • ${formatPrice(o.priceUSD)} (${escapeHtml(o.source || 'server')})</div>
              </div>`
            )
            .join('')
        : '<p style="color:var(--text-muted);">No submitted orders yet.</p>';

      const cartHtml = cartCars.length
        ? cartCars
            .map(
              (c) => `
              <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--border-subtle);">
                <span><strong>${escapeHtml(c.brand)} ${escapeHtml(c.model)}</strong> — ${formatPrice(c.price)}</span>
                <button type="button" class="btn btn--gold btn--sm" data-cart-go="${escapeHtml(c.id)}">${escapeHtml(t('btnOrder'))}</button>
              </div>`
            )
            .join('')
        : '<p style="color:var(--text-muted);">Reservation cart is empty.</p>';

      el.utilityModalBody.innerHTML = `<h4 style="margin-top:0;">Selected Vehicles</h4>${cartHtml}<h4 style="margin-top:20px;">Submitted Orders</h4>${ordersHtml}`;
      el.utilityModalBody.querySelectorAll('[data-cart-go]').forEach((b) => b.addEventListener('click', () => startOrderForCar(b.dataset.cartGo)));
    } else if (mode === 'profile') {
      el.utilityModalTitle.textContent = t('profileTitle');
      el.utilityModalBody.innerHTML = `
        <div style="display:grid; gap:14px;">
          <div style="padding:16px; border-radius:14px; background:var(--bg-surface); border:1px solid var(--border-subtle);">
            <strong>VELOCITY MOTORS Client Guest</strong>
            <p style="margin:6px 0 0; color:var(--text-muted); font-size:0.88rem;">
              Saved Favorites: ${state.favorites.length} • Compare Queue: ${state.compare.length} • Orders: ${state.orders.length}
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn--outline" id="profileThemeBtn">Toggle Dark / Light Mode (${state.theme.toUpperCase()})</button>
          </div>
        </div>`;
      document.getElementById('profileThemeBtn').addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        openUtilityModal('profile');
      });
    }
    el.utilityModal.classList.add('open');
  }

  function closeModals() {
    el.detailModal.classList.remove('open');
    el.utilityModal.classList.remove('open');
  }

  // AI Smart Seller Integration (Strictly Backend-Driven, Zero Fake AI)
  function renderAiPrompts() {
    const prompts = t('aiPrompts');
    if (!Array.isArray(prompts)) return;
    el.aiPromptsList.innerHTML = prompts
      .map((q) => `<button type="button" data-ai-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
      .join('');
    el.aiPromptsList.querySelectorAll('[data-ai-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.aiInput.value = btn.dataset.aiQ;
        el.aiForm.dispatchEvent(new Event('submit', { cancelable: true }));
      });
    });
  }

  function appendChatMsg(role, text) {
    const div = document.createElement('div');
    div.className = `chat-msg ${role === 'user' ? 'chat-msg--user' : 'chat-msg--ai'}`;
    div.textContent = text;
    el.aiMessages.appendChild(div);
    el.aiMessages.scrollTop = el.aiMessages.scrollHeight;
  }

  async function checkAiAvailability() {
    if (window.location.protocol === 'file:') {
      state.aiAvailable = false;
      updateAiStatusUI();
      return;
    }
    try {
      const res = await fetch('/api/ai/status');
      const data = await res.json();
      state.aiAvailable = Boolean(res.ok && data.available);
    } catch {
      state.aiAvailable = false;
    }
    updateAiStatusUI();
  }

  function updateAiStatusUI() {
    if (state.aiAvailable === true) {
      el.aiStatusPill.textContent = 'ONLINE • API READY';
      el.aiStatusPill.className = 'badge badge--gold';
      el.aiStatusNote.textContent = 'Connected to OpenAI API via secure Express backend.';
    } else {
      el.aiStatusPill.textContent = 'API KEY REQUIRED';
      el.aiStatusPill.className = 'badge badge--used';
      el.aiStatusNote.textContent = t('aiUnavailable');
    }
  }

  async function handleAiSubmit(e) {
    e.preventDefault();
    const message = el.aiInput.value.trim();
    if (!message) return;

    appendChatMsg('user', message);
    el.aiInput.value = '';

    if (window.location.protocol === 'file:') {
      appendChatMsg('ai', t('aiUnavailable'));
      return;
    }

    const typingNode = document.createElement('div');
    typingNode.className = 'chat-msg chat-msg--ai';
    typingNode.textContent = '...';
    el.aiMessages.appendChild(typingNode);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          language: state.lang,
          carId: state.aiFocusedCarId,
          history: state.aiHistory.slice(-6)
        })
      });
      const data = await res.json();
      typingNode.remove();

      if (!res.ok || !data.ok) {
        appendChatMsg('ai', data.available === false ? t('aiUnavailable') : (data.error || t('aiUnavailable')));
        return;
      }

      state.aiHistory.push({ role: 'user', content: message });
      state.aiHistory.push({ role: 'assistant', content: data.reply });
      appendChatMsg('ai', data.reply);
    } catch {
      typingNode.remove();
      appendChatMsg('ai', t('aiUnavailable'));
    }
  }

  // Order Form Validation & Submission
  async function handleOrderSubmit(e) {
    e.preventDefault();
    const name = el.orderName.value.trim();
    const phone = el.orderPhone.value.trim();
    const carId = el.orderCarSelect.value;
    const note = el.orderNote.value.trim();

    if (name.length < 2) {
      el.orderFeedback.style.color = 'var(--accent-crimson)';
      el.orderFeedback.textContent = t('errName');
      return;
    }

    const cleanedPhone = phone.replace(/[\s()-]/g, '');
    if (!/^\+?[0-9]{9,15}$/.test(cleanedPhone)) {
      el.orderFeedback.style.color = 'var(--accent-crimson)';
      el.orderFeedback.textContent = t('errPhone');
      return;
    }

    const car = getCarById(carId);
    if (!car) {
      el.orderFeedback.style.color = 'var(--accent-crimson)';
      el.orderFeedback.textContent = t('errCar');
      return;
    }

    let serverOrder = null;
    if (window.location.protocol !== 'file:') {
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, phone, carId, note })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          serverOrder = { ...data.order, source: 'server' };
        }
      } catch {
        // Fallback to explicit local confirmation when backend isn't running
      }
    }

    if (serverOrder) {
      state.orders.unshift(serverOrder);
      el.orderFeedback.style.color = 'var(--accent-emerald)';
      el.orderFeedback.textContent = `${t('orderSuccessServer')} ${serverOrder.orderId}`;
    } else {
      const localOrder = {
        orderId: `LOCAL-${Date.now().toString(36).toUpperCase()}`,
        customerName: name,
        phone,
        carId: car.id,
        carName: `${car.brand} ${car.model} (${car.year})`,
        priceUSD: car.price,
        note,
        source: 'local-browser',
        createdAt: new Date().toISOString()
      };
      state.orders.unshift(localOrder);
      el.orderFeedback.style.color = 'var(--accent-gold)';
      el.orderFeedback.textContent = `${t('orderSuccessLocal')} (${localOrder.orderId})`;
    }

    saveJSON('vm_orders', state.orders);
    updateBadges();
    el.orderForm.reset();
    showToast('Order registered!');
  }

  // Hash Route & 404 Handling
  function handleHashRoute() {
    const hash = window.location.hash.replace('#', '');
    const validIds = ['', 'home', 'promo-section', 'brands', 'catalog', 'limited-section', 'electric-section', 'compare-section', 'ai-seller', 'about-section', 'order-section'];
    const isUnknown = hash && !validIds.includes(hash);
    el.notFoundSection.style.display = isUnknown ? 'block' : 'none';
    if (isUnknown) {
      el.notFoundSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // Initialize Everything
  function init() {
    applyTheme(state.theme);
    populateSelectOptions();
    renderHeroCarousel();
    renderBrandShowrooms();
    applyTranslations();
    updateBadges();
    appendChatMsg('ai', t('aiWelcome'));
    checkAiAvailability();
    handleHashRoute();

    // Preloader hide
    setTimeout(() => el.preloader.classList.add('is-hidden'), 300);

    // Offline/Online listeners
    const syncNetworkState = () => el.offlineBanner.classList.toggle('visible', !navigator.onLine);
    window.addEventListener('online', syncNetworkState);
    window.addEventListener('offline', syncNetworkState);
    syncNetworkState();

    // Scroll effects
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      el.siteHeader.classList.toggle('is-scrolled', y > 30);
      el.backToTopBtn.classList.toggle('visible', y > 450);
    });

    el.backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Language Dropdown
    el.langToggleBtn.addEventListener('click', () => {
      const open = el.langMenu.classList.toggle('open');
      el.langToggleBtn.setAttribute('aria-expanded', String(open));
    });

    el.langMenu.querySelectorAll('button[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        localStorage.setItem('vm_lang', state.lang);
        el.langMenu.classList.remove('open');
        applyTranslations();
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.lang-dropdown')) {
        el.langMenu.classList.remove('open');
      }
    });

    // Theme Toggle
    el.themeToggleBtn.addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));

    // Mobile Drawer
    el.hamburgerBtn.addEventListener('click', () => el.mobileDrawer.classList.add('open'));
    el.closeDrawerBtn.addEventListener('click', () => el.mobileDrawer.classList.remove('open'));
    el.mobileDrawer.addEventListener('click', (e) => {
      if (e.target === el.mobileDrawer || e.target.hasAttribute('data-drawer-link')) {
        el.mobileDrawer.classList.remove('open');
      }
    });

    // Navbar Utility Buttons
    el.navSearchBtn.addEventListener('click', () => {
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => el.searchInput.focus(), 350);
    });
    el.navFavBtn.addEventListener('click', () => openUtilityModal('favorites'));
    el.navCartBtn.addEventListener('click', () => openUtilityModal('cart'));
    el.navProfileBtn.addEventListener('click', () => openUtilityModal('profile'));

    // Hero Carousel Controls, Auto-Rotation, Hover Pause & Touch Swipe
    el.heroPrev.addEventListener('click', () => goToHeroSlide(state.heroIndex - 1));
    el.heroNext.addEventListener('click', () => goToHeroSlide(state.heroIndex + 1));
    el.heroStage.addEventListener('mouseenter', () => (state.heroPaused = true));
    el.heroStage.addEventListener('mouseleave', () => (state.heroPaused = false));

    let touchStartX = 0;
    el.heroStage.addEventListener('touchstart', (e) => (touchStartX = e.changedTouches[0].clientX), { passive: true });
    el.heroStage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) goToHeroSlide(state.heroIndex + (dx < 0 ? 1 : -1));
    });

    setInterval(() => {
      if (!state.heroPaused) goToHeroSlide(state.heroIndex + 1);
    }, 5200);

    // Promo Carousel Controls
    el.promoPrev.addEventListener('click', () => goToPromoSlide(state.promoIndex - 1));
    el.promoNext.addEventListener('click', () => goToPromoSlide(state.promoIndex + 1));

    // Catalog Filter Listeners
    const filterInputs = [
      el.searchInput,
      el.filterGroup,
      el.filterBrand,
      el.filterBody,
      el.filterFuel,
      el.filterCondition,
      el.filterYearMin,
      el.filterYearMax,
      el.filterMaxPrice,
      el.filterMinHp,
      el.sortSelect
    ];
    filterInputs.forEach((input) => {
      input.addEventListener('input', () => {
        state.currentPage = 1;
        renderCatalog();
      });
      input.addEventListener('change', () => {
        if (input === el.filterGroup) {
          state.activePill = el.filterGroup.value;
          syncPills();
        }
        state.currentPage = 1;
        renderCatalog();
      });
    });

    el.categoryPills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pill = btn.dataset.pill;
        state.activePill = pill;
        el.filterGroup.value = ['all', 'bmw', 'mercedes', 'lamborghini', 'ferrari', 'uzbekistan', 'limited', 'electric'].includes(pill)
          ? pill
          : 'all';
        state.currentPage = 1;
        syncPills();
        renderCatalog();
      });
    });

    el.clearFiltersBtn.addEventListener('click', () => resetFilters(true));
    el.clearCompareBtn.addEventListener('click', () => {
      state.compare = [];
      saveJSON('vm_compare', []);
      renderCatalog();
      renderLimitedSection();
      renderElectricSection();
      renderComparison();
    });

    // Forms & Modals
    el.aiForm.addEventListener('submit', handleAiSubmit);
    el.orderForm.addEventListener('submit', handleOrderSubmit);
    el.closeDetailModal.addEventListener('click', closeModals);
    el.closeUtilityModal.addEventListener('click', closeModals);
    el.detailModal.addEventListener('click', (e) => { if (e.target === el.detailModal) closeModals(); });
    el.utilityModal.addEventListener('click', (e) => { if (e.target === el.utilityModal) closeModals(); });
    el.backHomeBtn.addEventListener('click', () => {
      window.location.hash = '#home';
      handleHashRoute();
    });
    window.addEventListener('hashchange', handleHashRoute);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModals();
        el.mobileDrawer.classList.remove('open');
        el.langMenu.classList.remove('open');
      }
    });
  }

  init();
})();
