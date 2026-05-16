<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../helpers/csrf.php';
require_once __DIR__ . '/../helpers/response.php';

requireCsrf();
$_SESSION = [];
session_destroy();
jsonResponse(['ok' => true]);
