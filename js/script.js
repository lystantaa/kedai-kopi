/**
 * Initialize navbar drawer, search bar, shopping cart toggles, and outside-click dismissal.
 */
const initNavDrawers = () => {
  const navbarNav = document.querySelector('.navbar-nav');
  const searchForm = document.querySelector('.search-form');
  const searchBox = document.querySelector('#search-box');
  const shoppingCart = document.querySelector('.shopping-cart');

  const hamburgerBtn = document.querySelector('#hamburger-menu');
  const searchBtn = document.querySelector('#search-button');
  const cartBtn = document.querySelector('#shopping-cart-button');

  if (hamburgerBtn && navbarNav) {
    hamburgerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      navbarNav.classList.toggle('active');
    });
  }

  if (searchBtn && searchForm && searchBox) {
    searchBtn.addEventListener('click', (e) => {
      e.preventDefault();
      searchForm.classList.toggle('active');
      if (searchForm.classList.contains('active')) {
        searchBox.focus();
      }
    });
  }

  if (cartBtn && shoppingCart) {
    cartBtn.addEventListener('click', (e) => {
      e.preventDefault();
      shoppingCart.classList.toggle('active');
    });
  }

  document.addEventListener('click', (e) => {
    // Ignore elements removed mid-click by Alpine re-renders (e.g. cart +/- buttons)
    if (!e.target.isConnected) return;

    if (hamburgerBtn && navbarNav && !hamburgerBtn.contains(e.target) && !navbarNav.contains(e.target)) {
      navbarNav.classList.remove('active');
    }
    if (searchBtn && searchForm && !searchBtn.contains(e.target) && !searchForm.contains(e.target)) {
      searchForm.classList.remove('active');
    }
    if (cartBtn && shoppingCart && !cartBtn.contains(e.target) && !shoppingCart.contains(e.target)) {
      shoppingCart.classList.remove('active');
    }
  });
};

/**
 * Initialize light/dark theme toggle with localStorage persistence.
 */
const initThemeToggle = () => {
  const themeToggle = document.querySelector('#theme-toggle');
  if (!themeToggle) return;

  const applyTheme = (theme) => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    themeToggle.title = theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap';
  };

  applyTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');

  themeToggle.addEventListener('click', (e) => {
    e.preventDefault();
    const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
  });
};

/**
 * Filter cards in a container by text query and optional category, toggling empty-state feedback.
 */
const filterContainerCards = ({ containerSelector, cardSelector, titleSelector, query, category = 'all' }) => {
  const container = document.querySelector(containerSelector);
  if (!container) return 0;

  let visibleCount = 0;
  container.querySelectorAll(cardSelector).forEach((card) => {
    const titleEl = card.querySelector(titleSelector);
    const title = titleEl ? titleEl.textContent.toLowerCase() : '';
    const cardCategory = card.dataset.category || 'all';
    const matchesQuery = !query || title.includes(query);
    const matchesCategory = category === 'all' || cardCategory === category;
    const isVisible = matchesQuery && matchesCategory;

    card.style.display = isVisible ? '' : 'none';
    if (isVisible) visibleCount++;
  });

  let emptyEl = container.querySelector('.search-empty');
  if (visibleCount === 0 && (query || category !== 'all')) {
    if (!emptyEl) {
      emptyEl = document.createElement('p');
      emptyEl.className = 'search-empty';
      emptyEl.textContent = 'Tidak ada item yang cocok dengan pencarian Anda.';
      container.appendChild(emptyEl);
    }
  } else if (emptyEl) {
    emptyEl.remove();
  }

  return visibleCount;
};

/**
 * Initialize unified search box, clear button, and menu category filter tabs.
 */
const initCatalogFilters = () => {
  const searchBox = document.querySelector('#search-box');
  const searchClear = document.querySelector('#search-clear');
  const filterButtons = document.querySelectorAll('.menu-filter-btn');
  let activeCategory = 'all';

  const applyAllFilters = () => {
    const query = searchBox ? searchBox.value.trim().toLowerCase() : '';
    if (searchClear) {
      searchClear.hidden = query.length === 0;
    }

    const menuMatches = filterContainerCards({
      containerSelector: '#menu .row',
      cardSelector: '.menu-card',
      titleSelector: '.menu-card-title',
      query,
      category: activeCategory,
    });

    filterContainerCards({
      containerSelector: '#products .row',
      cardSelector: '.product-card',
      titleSelector: 'h3',
      query,
    });

    return menuMatches;
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category || 'all';
      filterButtons.forEach((item) => item.classList.toggle('active', item === btn));
      applyAllFilters();
    });
  });

  if (searchBox) {
    searchBox.addEventListener('input', applyAllFilters);
    searchBox.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const menuMatches = applyAllFilters();
      const target = document.querySelector(menuMatches > 0 ? '#menu' : '#products');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  if (searchClear && searchBox) {
    searchClear.addEventListener('click', () => {
      searchBox.value = '';
      applyAllFilters();
      searchBox.focus();
    });
  }
};

/**
 * Initialize contact form submission to php/contact.php with user feedback.
 */
const initContactForm = () => {
  const contactForm = document.querySelector('#contactForm');
  const contactStatus = document.querySelector('#contact-status');
  if (!contactForm) return;

  const setStatus = (message, isError = false) => {
    if (!contactStatus) return;
    contactStatus.textContent = message;
    contactStatus.classList.toggle('is-error', isError);
  };

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.querySelector('#contact-name').value.trim();
    const email = document.querySelector('#contact-email').value.trim();
    const phone = document.querySelector('#contact-phone').value.trim();
    const message = document.querySelector('#contact-message').value.trim();

    if (!name || !email || !phone || !message) {
      setStatus('Mohon lengkapi nama, e-mail, nomor HP, dan pesan.', true);
      return;
    }

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    setStatus('Mengirim pesan...');

    try {
      const body = new URLSearchParams({ name, email, phone, message });
      const response = await fetch('php/contact.php', { method: 'POST', body });
      const result = await response.json();

      if (!response.ok || !result.ok) {
        setStatus(result.error || 'Gagal mengirim pesan.', true);
        return;
      }

      setStatus(result.message);
      contactForm.reset();
    } catch (err) {
      setStatus('Tidak dapat terhubung ke server.', true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
};

/**
 * Initialize scroll reveal animations, navbar scroll-spy, and back-to-top button.
 */
const initScrollEnhancements = () => {
  const revealTargets = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.navbar-nav a[href^="#"]');
  const backToTop = document.querySelector('#back-to-top');
  let ticking = false;

  const updateOnScroll = () => {
    ticking = false;
    const scrollPos = window.scrollY + 180;

    let currentId = 'home';
    sections.forEach((sec) => {
      if (scrollPos >= sec.offsetTop) {
        currentId = sec.id;
      }
    });

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
    });

    if (backToTop) {
      backToTop.classList.toggle('show', window.scrollY > 400);
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    },
    { passive: true }
  );

  updateOnScroll();
};

initNavDrawers();
initThemeToggle();
initCatalogFilters();
initContactForm();
initScrollEnhancements();
