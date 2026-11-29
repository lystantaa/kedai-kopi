<?php
declare(strict_types=1);

require_once dirname(__FILE__) . '/helpers.php';

requirePostMethod();

$customer = validateCustomerInput($_POST);
$message = trim((string) ($_POST['message'] ?? ''));

if ($message === '' || mb_strlen($message) > 1000) {
    jsonResponse(400, ['error' => 'Pesan harus diisi (maksimal 1000 karakter).']);
}

$storageDir = dirname(__FILE__) . '/storage';
if (!is_dir($storageDir) && !mkdir($storageDir, 0750, true) && !is_dir($storageDir)) {
    jsonResponse(500, ['error' => 'Gagal menyiapkan penyimpanan pesan.']);
}

$storageFile = $storageDir . '/messages.json';
$entries = [];
if (file_exists($storageFile)) {
    $decoded = json_decode((string) file_get_contents($storageFile), true);
    if (is_array($decoded)) {
        $entries = $decoded;
    }
}

$entries[] = [
    'id' => bin2hex(random_bytes(4)),
    'created_at' => date('c'),
    'name' => $customer['name'],
    'email' => $customer['email'],
    'phone' => $customer['phone'],
    'message' => $message,
];

$encoded = json_encode($entries, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
if ($encoded === false || file_put_contents($storageFile, $encoded, LOCK_EX) === false) {
    jsonResponse(500, ['error' => 'Gagal menyimpan pesan.']);
}

jsonResponse(201, [
    'ok' => true,
    'message' => 'Terima kasih, ' . $customer['name'] . '. Pesan Anda sudah kami terima.',
]);
