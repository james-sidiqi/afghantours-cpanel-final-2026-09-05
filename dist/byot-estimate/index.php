<?php
declare(strict_types=1);
// Prices remain off pending owner approval. No supplier data is loaded here.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); header('Allow: POST'); }
echo '{"status":"review"}';
