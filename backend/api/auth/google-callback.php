<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers/response.php';

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    errorResponse('Google OAuth environment variables are missing', 501);
}

$state = $_GET['state'] ?? '';
if (!$state || !hash_equals($_SESSION['oauth_state'] ?? '', (string) $state)) {
    errorResponse('Invalid OAuth state', 419);
}

$code = $_GET['code'] ?? '';
if (!$code) {
    errorResponse('Missing OAuth code', 400);
}

$tokenResponse = httpPostForm('https://oauth2.googleapis.com/token', [
    'code' => $code,
    'client_id' => GOOGLE_CLIENT_ID,
    'client_secret' => GOOGLE_CLIENT_SECRET,
    'redirect_uri' => GOOGLE_REDIRECT_URI,
    'grant_type' => 'authorization_code',
]);
$accessToken = $tokenResponse['access_token'] ?? null;
if (!$accessToken) {
    errorResponse('Google token exchange failed', 502);
}

$profile = httpGetJson('https://www.googleapis.com/oauth2/v3/userinfo', [
    'Authorization: Bearer ' . $accessToken,
]);
$googleId = (string) ($profile['sub'] ?? '');
$email = (string) ($profile['email'] ?? '');
$name = (string) ($profile['name'] ?? 'Monyaro user');
$avatar = (string) ($profile['picture'] ?? '');
if ($googleId === '' || $email === '') {
    errorResponse('Google profile is incomplete', 502);
}

$pdo = db();
$stmt = $pdo->prepare('SELECT id FROM users WHERE google_id = ? OR email = ? LIMIT 1');
$stmt->execute([$googleId, $email]);
$existing = $stmt->fetch();

if ($existing) {
    $userId = (int) $existing['id'];
    $stmt = $pdo->prepare('UPDATE users SET google_id = ?, name = ?, email = ?, avatar = ?, last_login = NOW() WHERE id = ?');
    $stmt->execute([$googleId, $name, $email, $avatar, $userId]);
} else {
    $stmt = $pdo->prepare('INSERT INTO users (google_id, name, email, avatar, last_login) VALUES (?, ?, ?, ?, NOW())');
    $stmt->execute([$googleId, $name, $email, $avatar]);
    $userId = (int) $pdo->lastInsertId();
}

session_regenerate_id(true);
$_SESSION['user_id'] = $userId;
$_SESSION['name'] = $name;
$_SESSION['email'] = $email;
unset($_SESSION['oauth_state']);

header('Location: ' . FRONTEND_URL, true, 302);
exit;

function httpPostForm(string $url, array $fields): array
{
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
            'content' => http_build_query($fields),
            'timeout' => 10,
        ],
    ]);
    $raw = file_get_contents($url, false, $context);
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}

function httpGetJson(string $url, array $headers = []): array
{
    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => implode("\r\n", $headers),
            'timeout' => 10,
        ],
    ]);
    $raw = file_get_contents($url, false, $context);
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}
