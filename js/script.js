// Toggle class active untuk hamburger menu
const navbarNav = document.querySelector('.navbar-nav');
// ketika hamburger menu di klik
document.querySelector('#hamburger-menu').onclick = (e) => {
  navbarNav.classList.toggle('active');
  e.preventDefault();
};

// Toggle class active untuk search form
const searchForm = document.querySelector('.search-form');
const searchBox = document.querySelector('#search-box');

document.querySelector('#search-button').onclick = (e) => {
  searchForm.classList.toggle('active');
  searchBox.focus();
  e.preventDefault();
};

// Toggle class active untuk shopping cart
const shoppingCart = document.querySelector('.shopping-cart');
document.querySelector('#shopping-cart-button').onclick = (e) => {
  shoppingCart.classList.toggle('active');
  e.preventDefault();
};

// Klik di luar elemen
const hm = document.querySelector('#hamburger-menu');
const sb = document.querySelector('#search-button');
const sc = document.querySelector('#shopping-cart-button');

document.addEventListener('click', function (e) {
  if (!e.target.isConnected) return;

  if (!hm.contains(e.target) && !navbarNav.contains(e.target)) {
    navbarNav.classList.remove('active');
  }

  if (!sb.contains(e.target) && !searchForm.contains(e.target)) {
    searchForm.classList.remove('active');
  }

  if (!sc.contains(e.target) && !shoppingCart.contains(e.target)) {
    shoppingCart.classList.remove('active');
  }
});

// Toggle Mode Gelap & Terang
const themeToggle = document.querySelector('#theme-toggle');
if (themeToggle) {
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
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';
    applyTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
  });
}

// Filter pencarian real-time untuk Menu & Produk
const updateSectionFilter = (containerSelector, cardSelector, titleSelector, query) => {
  const container = document.querySelector(containerSelector);
  if (!container) return 0;

  let visibleCount = 0;
  container.querySelectorAll(cardSelector).forEach((card) => {
    const titleEl = card.querySelector(titleSelector);
    const title = titleEl ? titleEl.textContent.toLowerCase() : '';
    const matches = !query || title.includes(query);
    card.style.display = matches ? '' : 'none';
    if (matches) visibleCount++;
  });

  let emptyEl = container.querySelector('.search-empty');
  if (query && visibleCount === 0) {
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

if (searchBox) {
  searchBox.addEventListener('input', () => {
    const query = searchBox.value.trim().toLowerCase();
    updateSectionFilter('#menu .row', '.menu-card', '.menu-card-title', query);
    updateSectionFilter('#products .row', '.product-card', 'h3', query);
  });

  searchBox.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const query = searchBox.value.trim().toLowerCase();
    const menuMatches = updateSectionFilter('#menu .row', '.menu-card', '.menu-card-title', query);
    const targetId = menuMatches > 0 ? '#menu' : '#products';
    const targetSection = document.querySelector(targetId);
    if (targetSection) {
      targetSection.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

// Form Kontak
const contactForm = document.querySelector('#contactForm');
const contactStatus = document.querySelector('#contact-status');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.querySelector('#contact-name').value.trim();
    const email = document.querySelector('#contact-email').value.trim();
    const phone = document.querySelector('#contact-phone').value.trim();
    const messageEl = document.querySelector('#contact-message');
    const message = messageEl ? messageEl.value.trim() : '';

    if (!name || !email || !phone || !message) {
      if (contactStatus) {
        contactStatus.textContent = 'Mohon lengkapi nama, e-mail, nomor HP, dan pesan.';
        contactStatus.classList.add('is-error');
      }
      return;
    }

    if (contactStatus) {
      contactStatus.textContent = `Terima kasih, ${name}. Pesan Anda sudah kami terima.`;
      contactStatus.classList.remove('is-error');
    }
    contactForm.reset();
  });
}
