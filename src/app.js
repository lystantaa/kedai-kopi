document.addEventListener('alpine:init', () => {
  Alpine.data('products', () => ({
    items: [
      {
        id: 1,
        name: 'Robusta Brazil',
        img: '1.jpg',
        price: 20000,
        description: 'Biji kopi Robusta asal Brazil dengan bodi tebal, aroma cokelat gelap, dan rasa kacang sangrai. Cocok untuk espresso maupun kopi susu.',
      },
      {
        id: 2,
        name: 'Arabica Blend',
        img: '2.jpg',
        price: 25000,
        description: 'Perpaduan biji Arabica pilihan dengan tingkat keasaman seimbang, rasa manis karamel lembut, dan rasa akhir yang bersih untuk seduhan harian.',
      },
      {
        id: 3,
        name: 'Primo Passo',
        img: '3.jpg',
        price: 30000,
        description: 'Racikan sangrai medium-dark dengan aroma rempah halus, rasa cokelat susu, dan tekstur lembut di setiap tegukan.',
      },
      {
        id: 4,
        name: 'Aceh Gayo',
        img: '4.jpg',
        price: 35000,
        description: 'Single origin dataran tinggi Gayo dengan karakter earthy yang khas, keasaman lembut, serta aroma herbal dan rempah hangat.',
      },
      {
        id: 5,
        name: 'Sumatra Mandheling',
        img: '5.jpg',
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

    add(newItem) {
      // cek apakah ada barang yang sama di cart
      const cartItem = this.items.find((item) => item.id === newItem.id);

      // jika belum ada atau cart kosong
      if (!cartItem) {
        this.items.push({ ...newItem, quantity: 1, total: newItem.price });
        this.quantity++;
        this.total += newItem.price;
      } else {
        // jika barang sudah ada, cek apakah barang beda atau sama dengan yang ada di cart
        this.items = this.items.map((item) => {
          // jika barang berbeda
          if (item.id !== newItem.id) {
            return item;
          } else {
            // jika barang sudah ada, tambah quantity dan totalnya
            item.quantity++;
            item.total = item.price * item.quantity;
            this.quantity++;
            this.total += item.price;
            return item;
          }
        });
      }
    },

    remove(id) {
      // ambil item yang mau diremove berdasarkan id
      const cartItem = this.items.find((item) => item.id === id);

      // cek apakah item ditemukan
      if (!cartItem) return;

      // jika item lebih dari 1
      if (cartItem.quantity > 1) {
        // telusuri 1 1
        this.items = this.items.map((item) => {
          // jika bukan barang yang diklik
          if (item.id !== id) {
            return item;
          } else {
            item.quantity--;
            item.total = item.price * item.quantity;
            this.quantity--;
            this.total -= item.price;
            return item;
          }
        });
      } else if (cartItem.quantity === 1) {
        // jika barangnya sisa 1
        this.items = this.items.filter((item) => item.id !== id);
        this.quantity--;
        this.total -= cartItem.price;
      }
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
          cart.items = [];
          cart.quantity = 0;
          cart.total = 0;
          form.reset();
          setCheckoutStatus('Pembayaran berhasil. Terima kasih!');
          validateCheckoutForm();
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
