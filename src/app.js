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

document.addEventListener('alpine:init', () => {
  Alpine.data('menu', () => ({
    items: [
      { id: 101, name: 'Espresso', category: 'espresso', img: 'menu/1.jpg', price: 15000 },
      { id: 102, name: 'Matcha', category: 'milk-tea', img: 'menu/2.jpg', price: 25000 },
      { id: 103, name: 'Cappuccino', category: 'milk-tea', img: 'menu/3.jpg', price: 30000 },
      { id: 104, name: 'Americano', category: 'espresso', img: 'menu/4.jpg', price: 20000 },
      { id: 105, name: 'Double Espresso', category: 'espresso', img: 'menu/5.jpg', price: 22000 },
      { id: 106, name: 'Long Black', category: 'espresso', img: 'menu/6.jpg', price: 20000 },
    ],
  }));

  Alpine.data('products', () => ({
    items: [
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
    ],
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

    init() {
      const savedItems = readJsonStorage(CART_STORAGE_KEY, []);
      if (Array.isArray(savedItems)) {
        this.items = savedItems
          .filter((item) => item && typeof item.id === 'number' && typeof item.price === 'number' && item.quantity > 0)
          .map((item) => ({ ...item, total: item.price * item.quantity }));
        this.recalculate();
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
      const existing = this.items.find((item) => item.id === newItem.id);

      if (!existing) {
        this.items.push({ ...newItem, quantity: 1, total: newItem.price });
      } else {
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
  });
});

const checkoutButton = document.querySelector('.checkout-button');
const checkoutStatus = document.querySelector('#checkout-status');
const checkoutForm = document.querySelector('#checkoutForm');

const setCheckoutStatus = (message, isError = false) => {
  if (!checkoutStatus) return;
  checkoutStatus.textContent = message;
  checkoutStatus.classList.toggle('is-error', isError);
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

if (checkoutForm && checkoutButton) {
  checkoutButton.disabled = true;
  checkoutForm.addEventListener('input', validateCheckoutForm);
  checkoutForm.addEventListener('keyup', validateCheckoutForm);

  checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const cart = Alpine.store('cart');
    if (!cart.items.length) {
      setCheckoutStatus('Keranjang belanja masih kosong.', true);
      return;
    }

    const data = new URLSearchParams(new FormData(checkoutForm));
    checkoutButton.disabled = true;
    checkoutButton.classList.add('disabled');
    setCheckoutStatus('Memproses pembayaran...');

    try {
      const response = await fetch('php/placeOrder.php', { method: 'POST', body: data });
      const result = await response.json();

      if (!response.ok || !result.token) {
        setCheckoutStatus(result.error || 'Gagal membuat transaksi.', true);
        validateCheckoutForm();
        return;
      }

      if (!window.snap || typeof window.snap.pay !== 'function') {
        setCheckoutStatus('Token transaksi dibuat, tetapi Midtrans Snap belum dimuat.', true);
        validateCheckoutForm();
        return;
      }

      setCheckoutStatus('');
      window.snap.pay(result.token, {
        onSuccess: () => {
          cart.saveLastOrder({
            orderId: result.order_id,
            grossAmount: result.gross_amount,
          });
          cart.clear();
          checkoutForm.reset();
          setCheckoutStatus('Pembayaran berhasil. Terima kasih!');
        },
        onPending: () => {
          setCheckoutStatus('Menunggu penyelesaian pembayaran.');
          validateCheckoutForm();
        },
        onError: () => {
          setCheckoutStatus('Pembayaran gagal diproses.', true);
          validateCheckoutForm();
        },
        onClose: () => {
          setCheckoutStatus('Jendela pembayaran ditutup.');
          validateCheckoutForm();
        },
      });
    } catch (err) {
      setCheckoutStatus('Tidak dapat terhubung ke server pembayaran.', true);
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
