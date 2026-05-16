<?php
declare(strict_types=1);

function loadEnvFile(string $path): void
{
    if (!is_file($path)) {
        return;
    }

    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value, " \t\n\r\0\x0B\"'");
        if ($key !== '' && getenv($key) === false) {
            putenv($key . '=' . $value);
            $_ENV[$key] = $value;
        }
    }
}

loadEnvFile(__DIR__ . '/../.env');
loadEnvFile(__DIR__ . '/../../.env');

function envValue(string $key, mixed $default = null): mixed
{
    $value = getenv($key);
    return $value === false ? $default : $value;
}

define('APP_ENV', envValue('APP_ENV', 'local'));
define('FRONTEND_URL', envValue('FRONTEND_URL', 'http://localhost:5173'));
define('DB_HOST', envValue('DB_HOST', '127.0.0.1'));
define('DB_NAME', envValue('DB_NAME', 'monyaro'));
define('DB_USER', envValue('DB_USER', 'root'));
define('DB_PASS', envValue('DB_PASS', ''));
// Legacy OAuth constants kept for backward compatibility with old endpoints.
// Current active authentication flow uses email/password endpoints.
define('GOOGLE_CLIENT_ID', envValue('GOOGLE_CLIENT_ID', ''));
define('GOOGLE_CLIENT_SECRET', envValue('GOOGLE_CLIENT_SECRET', ''));
define('GOOGLE_REDIRECT_URI', envValue('GOOGLE_REDIRECT_URI', 'http://localhost:8000/api/auth/google-callback.php'));
define('GROQ_API_KEY', envValue('GROQ_API_KEY', ''));
define('GROQ_MODEL', envValue('GROQ_MODEL', 'llama-3.1-8b-instant'));
define('REDIS_HOST', envValue('REDIS_HOST', '127.0.0.1'));
define('REDIS_PORT', (int) envValue('REDIS_PORT', 6379));
define('REDIS_PASSWORD', envValue('REDIS_PASSWORD', ''));

ini_set('display_errors', APP_ENV === 'local' ? '1' : '0');
error_reporting(E_ALL);

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && (APP_ENV === 'local' || $origin === FRONTEND_URL)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

session_set_cookie_params([
    'httponly' => true,
    'secure' => APP_ENV !== 'local',
    'samesite' => 'Lax',
]);
session_start();
