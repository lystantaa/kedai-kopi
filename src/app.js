const CART_STORAGE_KEY = 'kenangan_senja_cart';
let toastTimer = null;

const showCartToast = (message) => {
  const toast = document.querySelector('#cart-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
};

document.addEventListener('alpine:init', () => {
  Alpine.data('menu', () => ({
    items: [
      { id: 101, name: 'Espresso', img: 'menu/1.jpg', price: 15000 },
      { id: 102, name: 'Matcha', img: 'menu/2.jpg', price: 25000 },
      { id: 103, name: 'Cappuccino', img: 'menu/3.jpg', price: 30000 },
      { id: 104, name: 'Americano', img: 'menu/4.jpg', price: 20000 },
      { id: 105, name: 'Double Espresso', img: 'menu/5.jpg', price: 22000 },
      { id: 106, name: 'Long Black', img: 'menu/6.jpg', price: 20000 },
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

    init() {
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return;

        this.items = parsed
          .filter((item) => item && typeof item.id === 'number' && typeof item.price === 'number' && item.quantity > 0)
          .map((item) => ({ ...item, total: item.price * item.quantity }));
        this.recalculate();
      } catch (err) {
        this.items = [];
      }
    },

    recalculate() {
      this.quantity = this.items.reduce((sum, item) => sum + item.quantity, 0);
      this.total = this.items.reduce((sum, item) => sum + item.total, 0);
    },

    save() {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.items));
      } catch (err) {
        // Ignore storage quota errors
      }
      if (typeof validateCheckoutForm === 'function') {
        validateCheckoutForm();
      }
    },

    clear() {
      this.items = [];
      this.recalculate();
      this.save();
    },

    add(newItem) {
      const cartItem = this.items.find((item) => item.id === newItem.id);

      if (!cartItem) {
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
      const cartItem = this.items.find((item) => item.id === id);
      if (!cartItem) return;

      if (cartItem.quantity > 1) {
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

// Form Validasi
const checkoutButton = document.querySelector('.checkout-button');
const checkoutStatus = document.querySelector('#checkout-status');
checkoutButton.disabled = true;

const setCheckoutStatus = (message, isError = false) => {
  if (!checkoutStatus) return;
  checkoutStatus.textContent = message;
  checkoutStatus.classList.toggle('is-error', isError);
};

const form = document.querySelector('#checkoutForm');
const validateCheckoutForm = () => {
  const name = form.querySelector('#name').value.trim();
  const email = form.querySelector('#email').value.trim();
  const phone = form.querySelector('#phone').value.trim();
  const cartHasItems = Alpine.store('cart').items.length > 0;
  const isValid = cartHasItems && name.length > 0 && email.length > 0 && phone.length > 0;

  checkoutButton.disabled = !isValid;
  checkoutButton.classList.toggle('disabled', !isValid);
};

form.addEventListener('input', validateCheckoutForm);
form.addEventListener('keyup', validateCheckoutForm);

// kirim data ketika form checkout disubmit
form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const cart = Alpine.store('cart');
  if (!cart.items.length) {
    setCheckoutStatus('Keranjang belanja masih kosong.', true);
    return;
  }

  const formData = new FormData(form);
  const data = new URLSearchParams(formData);

  checkoutButton.disabled = true;
  checkoutButton.classList.add('disabled');
  setCheckoutStatus('Memproses pembayaran...');

  try {
    const response = await fetch('php/placeOrder.php', {
      method: 'POST',
      body: data,
    });
    const result = await response.json();

    if (!response.ok || !result.token) {
      setCheckoutStatus(result.error || 'Gagal membuat transaksi.', true);
      validateCheckoutForm();
      return;
    }

    if (window.snap && typeof window.snap.pay === 'function') {
      setCheckoutStatus('');
      window.snap.pay(result.token, {
        onSuccess: () => {
          cart.clear();
          form.reset();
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
    } else {
      setCheckoutStatus('Token transaksi dibuat, tetapi Midtrans Snap belum dimuat.', true);
      validateCheckoutForm();
    }
  } catch (err) {
    setCheckoutStatus('Tidak dapat terhubung ke server pembayaran.', true);
    validateCheckoutForm();
  }
});

// untuk format pesan ringkasan pesanan
const formatMessage = (obj) => {
  return `Data Customer
  Nama  :  ${obj.name}
  Email :  ${obj.email}
  No HP :  ${obj.phone}

Data Pesanan
${JSON.parse(obj.items)
  .map((item) => `${item.name} ${item.quantity} x ${rupiah(item.total)}\n`)
  .join('')}TOTAL: ${rupiah(obj.total)}

Terima kasih telah memesan di kedai kopi kami.`;
};

// konversi Ke Rupiah
const rupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(number);
};
