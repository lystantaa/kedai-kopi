<?php
declare(strict_types=1);

const STORAGE_GUARD_HEADER = "<?php http_response_code(403); exit; ?>\n";

/**
 * Send a JSON HTTP response and terminate request execution.
 */
function jsonResponse(int $statusCode, array $payload): void
{
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

/**
 * Enforce HTTP POST for API endpoints.
 */
function requirePostMethod(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        jsonResponse(405, ['error' => 'Method tidak diizinkan.']);
    }
}

/**
 * Validate and normalize customer contact fields from POST input.
 *
 * @return array{name: string, email: string, phone: string}
 */
function validateCustomerInput(array $source): array
{
    $name = trim((string) ($source['name'] ?? ''));
    $email = trim((string) ($source['email'] ?? ''));
    $phone = trim((string) ($source['phone'] ?? ''));

    if ($name === '' || mb_strlen($name) > 100) {
        jsonResponse(400, ['error' => 'Nama pelanggan tidak valid.']);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(400, ['error' => 'Format e-mail tidak valid.']);
    }

    $digitsOnly = preg_replace('/\D/', '', $phone) ?? '';
    if (!preg_match('/^[0-9+\-\s]{7,20}$/', $phone) || strlen($digitsOnly) < 8 || strlen($digitsOnly) > 15) {
        jsonResponse(400, ['error' => 'Nomor telepon harus berisi 8–15 digit angka yang valid.']);
    }

    return [
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
    ];
}

/**
 * Return the authoritative server-side product & menu catalog.
 *
 * @return array<int, array{name: string, price: int}>
 */
function getProductCatalog(): array
{
    return [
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
        107 => ['name' => 'Kopi Susu Gula Aren', 'price' => 24000],
        108 => ['name' => 'Caffè Latte', 'price' => 28000],
        109 => ['name' => 'Moccacino', 'price' => 30000],
        110 => ['name' => 'Cold Brew', 'price' => 25000],
    ];
}

/**
 * Ensure the private storage directory exists with an Apache deny rule.
 */
function ensureStorageDir(): string
{
    $storageDir = dirname(__FILE__) . '/storage';
    if (!is_dir($storageDir) && !mkdir($storageDir, 0750, true) && !is_dir($storageDir)) {
        jsonResponse(500, ['error' => 'Gagal menyiapkan penyimpanan server.']);
    }

    $htaccessPath = $storageDir . '/.htaccess';
    if (!file_exists($htaccessPath)) {
        $rules = "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Deny from all\n</IfModule>\n";
        @file_put_contents($htaccessPath, $rules, LOCK_EX);
    }

    return $storageDir;
}

/**
 * Atomically read, mutate, and persist a PHP-guarded JSON file under an exclusive lock.
 *
 * @template T
 * @param callable(array): array $mutator
 */
function updateProtectedJsonStore(string $filename, callable $mutator): array
{
    $storageDir = ensureStorageDir();
    $filePath = $storageDir . '/' . $filename;

    $fp = fopen($filePath, 'c+');
    if ($fp === false) {
        jsonResponse(500, ['error' => 'Gagal membuka file penyimpanan.']);
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        jsonResponse(500, ['error' => 'Gagal mengunci file penyimpanan.']);
    }

    try {
        $raw = stream_get_contents($fp);
        $data = [];
        if (is_string($raw) && $raw !== '') {
            if (str_starts_with($raw, STORAGE_GUARD_HEADER)) {
                $raw = substr($raw, strlen(STORAGE_GUARD_HEADER));
            } elseif (str_starts_with($raw, '<?php')) {
                $newlinePos = strpos($raw, "\n");
                $raw = $newlinePos !== false ? substr($raw, $newlinePos + 1) : '';
            }
            $decoded = json_decode(trim($raw), true);
            if (is_array($decoded)) {
                $data = $decoded;
            }
        }

        $updated = $mutator($data);
        $encoded = json_encode($updated, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        if ($encoded === false) {
            jsonResponse(500, ['error' => 'Gagal mengkodekan data penyimpanan.']);
        }

        ftruncate($fp, 0);
        rewind($fp);
        if (fwrite($fp, STORAGE_GUARD_HEADER . $encoded) === false) {
            jsonResponse(500, ['error' => 'Gagal menulis data penyimpanan.']);
        }
        fflush($fp);

        return $updated;
    } finally {
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

/**
 * Read a PHP-guarded JSON store safely under a shared lock.
 */
function readProtectedJsonStore(string $filename): array
{
    $storageDir = ensureStorageDir();
    $filePath = $storageDir . '/' . $filename;
    if (!file_exists($filePath)) {
        return [];
    }

    $fp = fopen($filePath, 'r');
    if ($fp === false) {
        return [];
    }

    flock($fp, LOCK_SH);
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    if (!is_string($raw) || $raw === '') {
        return [];
    }
    if (str_starts_with($raw, '<?php')) {
        $newlinePos = strpos($raw, "\n");
        $raw = $newlinePos !== false ? substr($raw, $newlinePos + 1) : '';
    }
    $decoded = json_decode(trim($raw), true);
    return is_array($decoded) ? $decoded : [];
}

/**
 * Enforce a per-IP sliding-window rate limit for public endpoints.
 */
function enforceRateLimit(string $bucket, int $maxRequests, int $windowSeconds): void
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = $bucket . ':' . hash('sha256', $ip);
    $now = time();
    $limited = false;

    updateProtectedJsonStore('ratelimit.php', function (array $store) use ($key, $now, $windowSeconds, $maxRequests, &$limited): array {
        $cutoff = $now - $windowSeconds;
        foreach ($store as $entryKey => $timestamps) {
            if (!is_array($timestamps)) {
                unset($store[$entryKey]);
                continue;
            }
            $filtered = array_values(array_filter($timestamps, static fn($ts): bool => is_int($ts) && $ts > $cutoff));
            if (count($filtered) === 0) {
                unset($store[$entryKey]);
            } else {
                $store[$entryKey] = $filtered;
            }
        }

        $current = $store[$key] ?? [];
        if (count($current) >= $maxRequests) {
            $limited = true;
            return $store;
        }

        $current[] = $now;
        $store[$key] = $current;
        return $store;
    });

    if ($limited) {
        jsonResponse(429, ['error' => 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.']);
    }
}

/**
 * Load Midtrans configuration and initialize the Midtrans SDK.
 */
function initMidtransConfig(): string
{
    require_once dirname(__FILE__) . '/midtrans-php-master/Midtrans.php';

    $configPath = dirname(__FILE__) . '/config.php';
    $midtransConfig = file_exists($configPath) ? require $configPath : [];
    $serverKey = (string) ($midtransConfig['server_key'] ?? (getenv('MIDTRANS_SERVER_KEY') ?: ''));

    if ($serverKey === '') {
        jsonResponse(500, ['error' => 'Konfigurasi server pembayaran belum diatur.']);
    }

    \Midtrans\Config::$serverKey = $serverKey;
    \Midtrans\Config::$isProduction = (bool) ($midtransConfig['is_production'] ?? false);
    \Midtrans\Config::$isSanitized = true;
    \Midtrans\Config::$is3ds = true;

    return $serverKey;
}

/**
 * Map Midtrans transaction_status and fraud_status to an internal order state.
 */
function mapMidtransOrderStatus(string $transactionStatus, string $fraudStatus = ''): string
{
    if ($transactionStatus === 'capture') {
        return $fraudStatus === 'challenge' ? 'pending' : 'paid';
    }
    if ($transactionStatus === 'settlement') {
        return 'paid';
    }
    if ($transactionStatus === 'pending') {
        return 'pending';
    }
    if (in_array($transactionStatus, ['deny', 'cancel', 'expire', 'failure'], true)) {
        return 'failed';
    }
    return 'pending';
}
