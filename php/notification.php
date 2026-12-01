<?php
declare(strict_types=1);

require_once dirname(__FILE__) . '/helpers.php';

requirePostMethod();
$serverKey = initMidtransConfig();

$rawBody = file_get_contents('php://input');
$payload = json_decode(is_string($rawBody) ? $rawBody : '', true);

if (json_last_error() !== JSON_ERROR_NONE || !is_array($payload)) {
    jsonResponse(400, ['error' => 'Payload notifikasi tidak valid.']);
}

$orderId = (string) ($payload['order_id'] ?? '');
$statusCode = (string) ($payload['status_code'] ?? '');
$grossAmount = (string) ($payload['gross_amount'] ?? '');
$signatureKey = (string) ($payload['signature_key'] ?? '');

if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signatureKey === '') {
    jsonResponse(400, ['error' => 'Field notifikasi tidak lengkap.']);
}

$expectedSignature = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);
if (!hash_equals($expectedSignature, $signatureKey)) {
    jsonResponse(403, ['error' => 'Signature notifikasi tidak valid.']);
}

$transactionStatus = (string) ($payload['transaction_status'] ?? '');
$fraudStatus = (string) ($payload['fraud_status'] ?? '');
$mappedStatus = mapMidtransOrderStatus($transactionStatus, $fraudStatus);
$found = false;

updateProtectedJsonStore('orders.php', function (array $orders) use ($orderId, $grossAmount, $mappedStatus, $transactionStatus, &$found): array {
    if (!isset($orders[$orderId]) || !is_array($orders[$orderId])) {
        return $orders;
    }

    $storedAmount = (int) ($orders[$orderId]['gross_amount'] ?? 0);
    $notifAmount = (int) round((float) $grossAmount);
    if ($storedAmount !== $notifAmount) {
        return $orders;
    }

    $found = true;
    $orders[$orderId]['status'] = $mappedStatus;
    $orders[$orderId]['midtrans_status'] = $transactionStatus;
    $orders[$orderId]['updated_at'] = date('c');
    return $orders;
});

if (!$found) {
    jsonResponse(404, ['error' => 'Order tidak ditemukan atau nominal tidak cocok.']);
}

jsonResponse(200, ['ok' => true, 'status' => $mappedStatus]);
