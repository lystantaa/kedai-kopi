<?php
declare(strict_types=1);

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

    if (!preg_match('/^[0-9+\-\s]{7,20}$/', $phone)) {
        jsonResponse(400, ['error' => 'Nomor telepon tidak valid.']);
    }

    return [
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
    ];
}
