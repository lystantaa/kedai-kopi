<?php
declare(strict_types=1);

require_once dirname(__FILE__) . '/helpers.php';

requirePostMethod();
enforceRateLimit('verify_order', 30, 300);
initMidtransConfig();

$orderId = trim((string) ($_POST['order_id'] ?? ''));
if (!preg_match('/^KS-[0-9]{14}-[a-f0-9]{6}$/', $orderId)) {
    jsonResponse(400, ['error' => 'Format order_id tidak valid.']);
}

$orders = readProtectedJsonStore('orders.php');
if (!isset($orders[$orderId]) || !is_array($orders[$orderId])) {
    jsonResponse(404, ['error' => 'Pesanan tidak ditemukan di server.']);
}

$storedOrder = $orders[$orderId];

try {
    /** @var object $statusObj */
    $statusObj = \Midtrans\Transaction::status($orderId);
} catch (\Throwable $e) {
    $message = $e->getMessage();
    if (str_contains($message, '404')) {
        jsonResponse(200, [
            'ok' => true,
            'verified' => false,
            'order_id' => $orderId,
            'gross_amount' => (int) $storedOrder['gross_amount'],
            'status' => (string) ($storedOrder['status'] ?? 'pending'),
            'transaction_status' => 'not_initiated',
        ]);
    }
    jsonResponse(502, ['error' => 'Gagal memverifikasi status pembayaran ke Midtrans.']);
}

$transactionStatus = (string) ($statusObj->transaction_status ?? '');
$fraudStatus = (string) ($statusObj->fraud_status ?? '');
$apiAmount = (int) round((float) ($statusObj->gross_amount ?? 0));
$storedAmount = (int) ($storedOrder['gross_amount'] ?? 0);

if ($apiAmount !== $storedAmount) {
    jsonResponse(409, ['error' => 'Nominal transaksi tidak sesuai dengan pesanan server.']);
}

$mappedStatus = mapMidtransOrderStatus($transactionStatus, $fraudStatus);

updateProtectedJsonStore('orders.php', function (array $currentOrders) use ($orderId, $mappedStatus, $transactionStatus): array {
    if (isset($currentOrders[$orderId]) && is_array($currentOrders[$orderId])) {
        $currentOrders[$orderId]['status'] = $mappedStatus;
        $currentOrders[$orderId]['midtrans_status'] = $transactionStatus;
        $currentOrders[$orderId]['updated_at'] = date('c');
    }
    return $currentOrders;
});

jsonResponse(200, [
    'ok' => true,
    'verified' => true,
    'order_id' => $orderId,
    'gross_amount' => $storedAmount,
    'status' => $mappedStatus,
    'transaction_status' => $transactionStatus,
]);
