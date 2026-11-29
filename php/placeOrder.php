<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

function jsonResponse(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method tidak diizinkan.']);
}

require_once dirname(__FILE__) . '/midtrans-php-master/Midtrans.php';

$configPath = dirname(__FILE__) . '/config.php';
$midtransConfig = file_exists($configPath) ? require $configPath : [];
$serverKey = $midtransConfig['server_key'] ?? (getenv('MIDTRANS_SERVER_KEY') ?: '');

if ($serverKey === '') {
    jsonResponse(500, ['error' => 'Konfigurasi server pembayaran belum diatur.']);
}

$name = trim((string) ($_POST['name'] ?? ''));
$email = trim((string) ($_POST['email'] ?? ''));
$phone = trim((string) ($_POST['phone'] ?? ''));
$rawItems = (string) ($_POST['items'] ?? '');

if ($name === '' || mb_strlen($name) > 100) {
    jsonResponse(400, ['error' => 'Nama pelanggan tidak valid.']);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(400, ['error' => 'Format e-mail tidak valid.']);
}

if (!preg_match('/^[0-9+\-\s]{7,20}$/', $phone)) {
    jsonResponse(400, ['error' => 'Nomor telepon tidak valid.']);
}

$requestedItems = json_decode($rawItems, true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($requestedItems) || count($requestedItems) === 0) {
    jsonResponse(400, ['error' => 'Daftar pesanan tidak valid atau kosong.']);
}

// Harga dan nama produk resmi dihitung di sisi server untuk mencegah manipulasi harga dari client
$catalog = [
    1 => ['name' => 'Robusta Brazil', 'price' => 20000],
    2 => ['name' => 'Arabica Blend', 'price' => 25000],
    3 => ['name' => 'Primo Passo', 'price' => 30000],
    4 => ['name' => 'Aceh Gayo', 'price' => 35000],
    5 => ['name' => 'Sumatra Mandheling', 'price' => 40000],
    101 => ['name' => 'Espresso', 'price' => 15000],
    102 => ['name' => 'Matcha', 'price' => 25000],
    103 => ['name' => 'Cappuccino', 'price' => 30000],
    104 => ['name' => 'Americano', 'price' => 20000],
    105 => ['name' => 'Double Espresso', 'price' => 22000],
    106 => ['name' => 'Long Black', 'price' => 20000],
];

$itemDetails = [];
$grossAmount = 0;

foreach ($requestedItems as $entry) {
    if (!is_array($entry) || !isset($entry['id'], $entry['quantity'])) {
        jsonResponse(400, ['error' => 'Format item pesanan tidak valid.']);
    }

    $id = filter_var($entry['id'], FILTER_VALIDATE_INT);
    $quantity = filter_var($entry['quantity'], FILTER_VALIDATE_INT);

    if ($id === false || !isset($catalog[$id])) {
        jsonResponse(400, ['error' => 'Produk tidak ditemukan di katalog.']);
    }

    if ($quantity === false || $quantity < 1 || $quantity > 99) {
        jsonResponse(400, ['error' => 'Jumlah produk harus antara 1 sampai 99.']);
    }

    $product = $catalog[$id];
    $itemDetails[] = [
        'id' => (string) $id,
        'price' => $product['price'],
        'quantity' => $quantity,
        'name' => $product['name'],
    ];
    $grossAmount += $product['price'] * $quantity;
}

\Midtrans\Config::$serverKey = $serverKey;
\Midtrans\Config::$isProduction = (bool) ($midtransConfig['is_production'] ?? false);
\Midtrans\Config::$isSanitized = true;
\Midtrans\Config::$is3ds = true;

$orderId = 'KS-' . date('YmdHis') . '-' . bin2hex(random_bytes(3));

$params = [
    'transaction_details' => [
        'order_id' => $orderId,
        'gross_amount' => $grossAmount,
    ],
    'customer_details' => [
        'first_name' => $name,
        'email' => $email,
        'phone' => $phone,
    ],
    'item_details' => $itemDetails,
];

try {
    $snapToken = \Midtrans\Snap::getSnapToken($params);
    jsonResponse(200, ['token' => $snapToken, 'order_id' => $orderId, 'gross_amount' => $grossAmount]);
} catch (\Throwable $e) {
    jsonResponse(502, ['error' => 'Gagal memproses transaksi pembayaran ke gateway.']);
}
