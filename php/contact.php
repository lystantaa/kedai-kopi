<?php
declare(strict_types=1);

require_once dirname(__FILE__) . '/helpers.php';

requirePostMethod();
enforceRateLimit('contact', 10, 300);

$customer = validateCustomerInput($_POST);
$message = trim((string) ($_POST['message'] ?? ''));

if ($message === '' || mb_strlen($message) > 1000) {
    jsonResponse(400, ['error' => 'Pesan harus diisi (maksimal 1000 karakter).']);
}

updateProtectedJsonStore('messages.php', function (array $entries) use ($customer, $message): array {
    $entries[] = [
        'id' => bin2hex(random_bytes(4)),
        'created_at' => date('c'),
        'name' => $customer['name'],
        'email' => $customer['email'],
        'phone' => $customer['phone'],
        'message' => $message,
    ];

    // Keep the most recent 500 messages to prevent unbounded file growth
    if (count($entries) > 500) {
        $entries = array_slice($entries, -500);
    }

    return $entries;
});

jsonResponse(201, [
    'ok' => true,
    'message' => 'Terima kasih, ' . $customer['name'] . '. Pesan Anda sudah kami terima.',
]);
