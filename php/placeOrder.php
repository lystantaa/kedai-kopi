<?php
declare(strict_types=1);

require_once dirname(__FILE__) . '/helpers.php';

requirePostMethod();
enforceRateLimit('place_order', 20, 300);
initMidtransConfig();

$customer = validateCustomerInput($_POST);
$rawItems = (string) ($_POST['items'] ?? '');

$requestedItems = json_decode($rawItems, true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($requestedItems) || count($requestedItems) === 0) {
    jsonResponse(400, ['error' => 'Daftar pesanan tidak valid atau kosong.']);
}

if (count($requestedItems) > 50) {
    jsonResponse(400, ['error' => 'Maksimal 50 baris item dalam satu pesanan.']);
}

// Authoritative server-side catalog prevents client-side price tampering
$catalog = getProductCatalog();
$aggregatedQuantities = [];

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

    $nextQuantity = ($aggregatedQuantities[$id] ?? 0) + $quantity;
    if ($nextQuantity > 99) {
        jsonResponse(400, ['error' => 'Total jumlah per produk maksimal 99.']);
    }

    $aggregatedQuantities[$id] = $nextQuantity;
}

$itemDetails = [];
$grossAmount = 0;

foreach ($aggregatedQuantities as $id => $quantity) {
    $product = $catalog[$id];
    $itemDetails[] = [
        'id' => (string) $id,
        'price' => $product['price'],
        'quantity' => $quantity,
        'name' => $product['name'],
    ];
    $grossAmount += $product['price'] * $quantity;
}

$orderId = 'KS-' . date('YmdHis') . '-' . bin2hex(random_bytes(3));

$params = [
    'transaction_details' => [
        'order_id' => $orderId,
        'gross_amount' => $grossAmount,
    ],
    'customer_details' => [
        'first_name' => $customer['name'],
        'email' => $customer['email'],
        'phone' => $customer['phone'],
    ],
    'item_details' => $itemDetails,
];

try {
    $snapToken = \Midtrans\Snap::getSnapToken($params);
} catch (\Throwable $e) {
    jsonResponse(502, ['error' => 'Gagal memproses transaksi pembayaran ke gateway.']);
}

updateProtectedJsonStore('orders.php', function (array $orders) use ($orderId, $grossAmount, $itemDetails, $customer): array {
    $orders[$orderId] = [
        'order_id' => $orderId,
        'gross_amount' => $grossAmount,
        'status' => 'pending',
        'midtrans_status' => 'created',
        'customer_name' => $customer['name'],
        'items' => $itemDetails,
        'created_at' => date('c'),
        'updated_at' => date('c'),
    ];

    // Keep the most recent 500 orders
    if (count($orders) > 500) {
        $orders = array_slice($orders, -500, null, true);
    }

    return $orders;
});

jsonResponse(200, [
    'token' => $snapToken,
    'order_id' => $orderId,
    'gross_amount' => $grossAmount,
]);
