const CART_STORAGE_KEY = 'kenangan_senja_cart';
const LAST_ORDER_STORAGE_KEY = 'kenangan_senja_last_order';
let toastTimer = null;

/**
 * Display a brief floating notification in the bottom-right corner.
 */
const showCartToast = (message) => {
  const toast = document.querySelector('#cart-toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
};

/**
 * Safely read and parse a JSON value from localStorage.
 */
const readJsonStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
};

/**
 * Safely persist a JSON-serializable value to localStorage.
 */
const writeJsonStorage = (key, value) => {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch (err) {
    // Ignore storage quota or private-mode restrictions
  }
};

const MENU_ITEMS = [
  {
    id: 101,
    name: 'Espresso',
    category: 'espresso',
    img: 'menu/1.jpg',
    price: 15000,
    description: 'Ekstraksi kopi murni bertekanan tinggi dengan crema keemasan tebal, rasa pekat, dan aroma sangrai yang kuat.',
  },
  {
    id: 102,
    name: 'Matcha',
    category: 'milk-tea',
    img: 'menu/2.jpg',
    price: 25000,
    description: 'Bubuk matcha pilihan berpadu susu hangat yang creamy dengan rasa umami lembut dan manis yang seimbang.',
  },
  {
    id: 103,
    name: 'Cappuccino',
    category: 'milk-tea',
    img: 'menu/3.jpg',
    price: 30000,
    description: 'Kombinasi espresso, susu steamed, dan microfoam lembut dengan taburan tipis cokelat di atasnya.',
  },
  {
    id: 104,
    name: 'Americano',
    category: 'espresso',
    img: 'menu/4.jpg',
    price: 20000,
    description: 'Espresso yang dituang ke dalam air panas sehingga menghasilkan kopi hitam dengan bodi lebih ringan dan rasa bersih.',
  },
  {
    id: 105,
    name: 'Double Espresso',
    category: 'espresso',
    img: 'menu/5.jpg',
    price: 22000,
    description: 'Dua shot espresso penuh untuk karakter rasa lebih intens, tebal, dan energi ekstra saat bekerja.',
  },
  {
    id: 106,
    name: 'Long Black',
    category: 'espresso',
    img: 'menu/6.jpg',
    price: 20000,
    description: 'Air panas yang diberi dua shot espresso di atasnya untuk menjaga lapisan crema tetap utuh dan aromatik.',
  },
  {
    id: 107,
    name: 'Kopi Susu Gula Aren',
    category: 'milk-tea',
    img: 'menu/7.jpg',
    price: 24000,
    description: 'Perpaduan espresso, susu segar dingin yang creamy, dan sirup gula aren Nusantara dengan manis legit yang seimbang.',
  },
  {
    id: 108,
    name: 'Caffè Latte',
    category: 'milk-tea',
    img: 'menu/8.jpg',
    price: 28000,
    description: 'Satu shot espresso halus berpadu susu steamed berlimpah dan microfoam tipis yang lembut di setiap tegukan.',
  },
  {
    id: 109,
    name: 'Moccacino',
    category: 'milk-tea',
    img: 'menu/9.jpg',
    price: 30000,
    description: 'Kombinasi espresso pekat, cokelat hitam premium, dan susu hangat lembut dengan taburan serutan cokelat di atasnya.',
  },
  {
    id: 110,
    name: 'Cold Brew',
    category: 'espresso',
    img: 'menu/10.jpg',
    price: 25000,
    description: 'Kopi hitam yang diseduh dingin selama 16 jam untuk karakter rasa halus, keasaman rendah, dan aroma cokelat karamel.',
  },
];

const PRODUCT_ITEMS = [
  {
    id: 1,
    name: 'Robusta Brazil',
    img: 'products/1.jpg',
    price: 20000,
    description: 'Biji kopi Robusta asal Brazil dengan bodi tebal, aroma cokelat gelap, dan rasa kacang sangrai. Cocok untuk espresso maupun kopi susu.',
  },
  {
    id: 2,
    name: 'Arabica Blend',
    img: 'products/2.jpg',
    price: 25000,
    description: 'Perpaduan biji Arabica pilihan dengan tingkat keasaman seimbang, rasa manis karamel lembut, dan rasa akhir yang bersih untuk seduhan harian.',
  },
  {
    id: 3,
    name: 'Primo Passo',
    img: 'products/3.jpg',
    price: 30000,
    description: 'Racikan sangrai medium-dark dengan aroma rempah halus, rasa cokelat susu, dan tekstur lembut di setiap tegukan.',
  },
  {
    id: 4,
    name: 'Aceh Gayo',
    img: 'products/4.jpg',
    price: 35000,
    description: 'Single origin dataran tinggi Gayo dengan karakter earthy yang khas, keasaman lembut, serta aroma herbal dan rempah hangat.',
  },
  {
    id: 5,
    name: 'Sumatra Mandheling',
    img: 'products/5.jpg',
    price: 40000,
    description: 'Kopi single origin Sumatra berbodi penuh dengan keasaman rendah, nuansa cokelat hitam, dan rasa manis alami yang tahan lama.',
  },
];

const CATALOG_MAP = new Map([...MENU_ITEMS, ...PRODUCT_ITEMS].map((item) => [item.id, item]));

document.addEventListener('alpine:init', () => {
  Alpine.data('menu', () => ({
    items: MENU_ITEMS,
  }));

  Alpine.data('products', () => ({
    items: PRODUCT_ITEMS,
  }));

  Alpine.store('detailModal', {
    isOpen: false,
    item: null,
    open(product) {
      this.item = product;
      this.isOpen = true;
    },
    close() {
      this.isOpen = false;
    },
  });

  Alpine.store('cart', {
    items: [],
    total: 0,
    quantity: 0,
    lastOrder: null,
    demoFallbackReady: false,

    init() {
      const savedItems = readJsonStorage(CART_STORAGE_KEY, []);
      if (Array.isArray(savedItems)) {
        this.items = savedItems
          .filter((item) => item && CATALOG_MAP.has(item.id) && Number.isInteger(item.quantity) && item.quantity > 0)
          .map((item) => {
            const official = CATALOG_MAP.get(item.id);
            const quantity = Math.min(99, item.quantity);
            return { ...official, quantity, total: official.price * quantity };
          });
        this.recalculate();
        this.save();
      }

      const savedOrder = readJsonStorage(LAST_ORDER_STORAGE_KEY, null);
      if (savedOrder && savedOrder.orderId) {
        this.lastOrder = savedOrder;
      }
    },

    recalculate() {
      this.quantity = this.items.reduce((sum, item) => sum + item.quantity, 0);
      this.total = this.items.reduce((sum, item) => sum + item.total, 0);
    },

    save() {
      writeJsonStorage(CART_STORAGE_KEY, this.items);
      if (typeof validateCheckoutForm === 'function') {
        validateCheckoutForm();
      }
    },

    clear() {
      this.items = [];
      this.demoFallbackReady = false;
      this.recalculate();
      this.save();
    },

    saveLastOrder(order) {
      this.lastOrder = order;
      writeJsonStorage(LAST_ORDER_STORAGE_KEY, order);
    },

    clearLastOrder() {
      this.lastOrder = null;
      writeJsonStorage(LAST_ORDER_STORAGE_KEY, null);
    },

    add(newItem) {
      setCheckoutStatus('');
      const existing = this.items.find((item) => item.id === newItem.id);

      if (!existing) {
        this.items.push({ ...newItem, quantity: 1, total: newItem.price });
      } else {
        if (existing.quantity >= 99) {
          showCartToast(`Maksimal 99 item untuk ${newItem.name}`);
          return;
        }
        this.items = this.items.map((item) => {
          if (item.id !== newItem.id) return item;
          const nextQty = item.quantity + 1;
          return { ...item, quantity: nextQty, total: item.price * nextQty };
        });
      }

      this.recalculate();
      this.save();
      showCartToast(`${newItem.name} ditambahkan ke keranjang`);
    },

    remove(id) {
      const existing = this.items.find((item) => item.id === id);
      if (!existing) return;

      if (existing.quantity > 1) {
        this.items = this.items.map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.quantity - 1;
          return { ...item, quantity: nextQty, total: item.price * nextQty };
        });
      } else {
        this.items = this.items.filter((item) => item.id !== id);
      }

      this.recalculate();
      this.save();
    },

    removeItem(id) {
      this.items = this.items.filter((item) => item.id !== id);
      this.recalculate();
      this.save();
    },
  });
});

const checkoutButton = document.querySelector('.checkout-button');
const checkoutStatus = document.querySelector('#checkout-status');
const checkoutForm = document.querySelector('#checkoutForm');
const demoCheckoutBtn = document.querySelector('#demo-checkout-btn');

const setCheckoutStatus = (message, isError = false) => {
  if (!checkoutStatus) return;
  checkoutStatus.textContent = message;
  checkoutStatus.classList.toggle('is-error', isError);
};

const getCustomerValidationError = () => {
  if (!checkoutForm) return 'Formulir checkout tidak ditemukan.';

  const name = checkoutForm.querySelector('#name').value.trim();
  const email = checkoutForm.querySelector('#email').value.trim();
  const phone = checkoutForm.querySelector('#phone').value.trim();
  const phoneDigits = phone.replace(/\D/g, '');

  if (name.length === 0 || name.length > 100) {
    return 'Nama pelanggan harus diisi (maksimal 100 karakter).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Format e-mail tidak valid.';
  }
  if (!/^[0-9+\-\s]{7,20}$/.test(phone) || phoneDigits.length < 8 || phoneDigits.length > 15) {
    return 'Nomor HP harus berisi 8–15 digit angka yang valid.';
  }
  return '';
};

const validateCheckoutForm = () => {
  if (!checkoutForm || !checkoutButton) return;

  const name = checkoutForm.querySelector('#name').value.trim();
  const email = checkoutForm.querySelector('#email').value.trim();
  const phone = checkoutForm.querySelector('#phone').value.trim();
  const hasCartItems = typeof Alpine !== 'undefined' && Alpine.store('cart').items.length > 0;
  const isValid = hasCartItems && name.length > 0 && email.length > 0 && phone.length > 0;

  checkoutButton.disabled = !isValid;
  checkoutButton.classList.toggle('disabled', !isValid);
};

const verifyOrderOnServer = async (orderId) => {
  const body = new URLSearchParams({ order_id: orderId });
  const response = await fetch('php/verifyOrder.php', { method: 'POST', body });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Verifikasi pembayaran gagal.');
  }
  return data;
};

if (demoCheckoutBtn) {
  demoCheckoutBtn.addEventListener('click', () => {
    const cart = Alpine.store('cart');
    if (!cart.items.length) return;

    const demoOrderId = `DEMO-${Date.now().toString().slice(-6)}`;
    cart.saveLastOrder({
      orderId: demoOrderId,
      grossAmount: cart.total,
    });
    cart.clear();
    if (checkoutForm) checkoutForm.reset();
    setCheckoutStatus(`Pesanan demo ${demoOrderId} berhasil dicatat.`);
  });
}

if (checkoutForm && checkoutButton) {
  checkoutButton.disabled = true;
  checkoutForm.addEventListener('input', validateCheckoutForm);
  checkoutForm.addEventListener('keyup', validateCheckoutForm);
  checkoutForm.addEventListener('change', validateCheckoutForm);
  window.addEventListener('pageshow', validateCheckoutForm);
  window.addEventListener('load', () => setTimeout(validateCheckoutForm, 150));

  checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const cart = Alpine.store('cart');
    if (!cart.items.length) {
      setCheckoutStatus('Keranjang belanja masih kosong.', true);
      return;
    }

    const validationError = getCustomerValidationError();
    if (validationError) {
      setCheckoutStatus(validationError, true);
      return;
    }

    const data = new URLSearchParams(new FormData(checkoutForm));
    checkoutButton.disabled = true;
    checkoutButton.classList.add('disabled');
    cart.demoFallbackReady = false;
    setCheckoutStatus('Memproses pembayaran...');

    try {
      const response = await fetch('php/placeOrder.php', { method: 'POST', body: data });
      const result = await response.json();

      if (!response.ok || !result.token) {
        if (response.status >= 500) {
          cart.demoFallbackReady = true;
        }
        setCheckoutStatus(result.error || 'Gagal membuat transaksi.', true);
        validateCheckoutForm();
        return;
      }

      if (!window.snap || typeof window.snap.pay !== 'function') {
        cart.demoFallbackReady = true;
        setCheckoutStatus('Midtrans Snap belum dimuat. Anda dapat menyelesaikan pesanan sebagai demo.', true);
        validateCheckoutForm();
        return;
      }

      setCheckoutStatus('');
      window.snap.pay(result.token, {
        onSuccess: async () => {
          setCheckoutStatus('Memverifikasi pembayaran...');
          try {
            const verified = await verifyOrderOnServer(result.order_id);
            if (verified.verified && verified.status === 'failed') {
              setCheckoutStatus('Transaksi ditolak atau dibatalkan oleh gateway.', true);
              validateCheckoutForm();
              return;
            }
            if (verified.verified && verified.status === 'pending') {
              setCheckoutStatus('Pembayaran sedang diproses. Menunggu konfirmasi gateway.');
              validateCheckoutForm();
              return;
            }
            cart.saveLastOrder({
              orderId: verified.order_id || result.order_id,
              grossAmount: verified.gross_amount || result.gross_amount,
            });
            cart.clear();
            checkoutForm.reset();
            setCheckoutStatus(
              verified.verified
                ? 'Pembayaran berhasil diverifikasi. Terima kasih!'
                : 'Pembayaran tercatat. Terima kasih!'
            );
          } catch (verifyErr) {
            setCheckoutStatus(verifyErr.message || 'Gagal memverifikasi status pembayaran.', true);
            validateCheckoutForm();
          }
        },
        onPending: () => {
          setCheckoutStatus('Menunggu penyelesaian pembayaran.');
          validateCheckoutForm();
        },
        onError: () => {
          cart.demoFallbackReady = true;
          setCheckoutStatus('Pembayaran gagal diproses. Bisa gunakan Mode Demo.', true);
          validateCheckoutForm();
        },
        onClose: () => {
          setCheckoutStatus('Jendela pembayaran ditutup.');
          validateCheckoutForm();
        },
      });
    } catch (err) {
      cart.demoFallbackReady = true;
      setCheckoutStatus('Gateway tidak terjangkau. Bisa selesaikan pesanan dengan Mode Demo.', true);
      validateCheckoutForm();
    }
  });
}

/**
 * Format an integer amount into Indonesian Rupiah currency.
 */
const rupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(number);
};
