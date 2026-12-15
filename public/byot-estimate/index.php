<?php
declare(strict_types=1);

// Only owner-approved public selling-price ranges. Never read supplier data here.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function byot_reply(array $body, int $status = 200): never {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function byot_review(): never { byot_reply(['status' => 'review']); }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    byot_reply(['status' => 'review'], 405);
}
$raw = file_get_contents('php://input', false, null, 0, 8193);
if ($raw === false || strlen($raw)>8192) byot_review();
try { $data = json_decode($raw, true, 8, JSON_THROW_ON_ERROR); }
catch (Throwable) { byot_review(); }
if (!is_array($data)) byot_review();
$key = [];
foreach (['days'=>[1,60],'adults'=>[1,30],'children'=>[0,29],'rooms'=>[1,30]] as $field=>[$min,$max]) {
    $x = $data[$field] ?? null;
    if (!is_int($x) || $x<$min || $x>$max) byot_review();
    $key[$field]=$x;
}
if ($key['adults']+$key['children']>30 || $key['rooms']>$key['adults']+$key['children']) byot_review();
$month = $data['month'] ?? null;
if (!is_string($month) || !preg_match('/^20[0-9]{2}-(0[1-9]|1[0-2])$/D',$month)) byot_review();
$key['month']=$month;
$tiers=['budget','standard','premium','luxury'];
foreach (['transport'=>$tiers,'accommodation'=>$tiers,'flights'=>['yes','no'],'meals'=>['breakfast','all-inclusive']] as $field=>$allowed) {
    $x=$data[$field] ?? null;
    if (!in_array($x,$allowed,true)) byot_review();
    $key[$field]=$x;
}
$size=0;
foreach (['provinces','attractions','activities'] as $field) {
    $ids=$data[$field] ?? null;
    if (!is_array($ids) || !array_is_list($ids) || count($ids)>18) byot_review();
    foreach ($ids as $id) if (!is_string($id) || !preg_match('/^[A-Z0-9][A-Z0-9_-]{0,63}$/D',$id)) byot_review();
    $ids=array_values(array_unique($ids));
    $size+=count($ids);
    sort($ids,SORT_STRING);
    $key[$field]=$ids;
}
if (!$key['provinces'] || $size>18) byot_review();
ksort($key,SORT_STRING);
$hash=hash('sha256',json_encode($key,JSON_UNESCAPED_SLASHES));
$doc=realpath((string)($_SERVER['DOCUMENT_ROOT'] ?? ''));
$config=getenv('AFGHANTOURS_BYOT_APPROVED_RANGES');
$path=is_string($config) && str_starts_with($config,'/') ? realpath($config) : false;
if (!$doc || !$path || !is_file($path) || $path===$doc ||
    str_starts_with($path,rtrim($doc,DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR) ||
    !is_readable($path) || filesize($path)>1048576) byot_review();
try {
    $registry=json_decode((string)file_get_contents($path),true,10,JSON_THROW_ON_ERROR);
    $row=$registry['ranges'][$hash] ?? null;
} catch (Throwable) { byot_review(); }
$today=(new DateTimeImmutable('now',new DateTimeZone('Asia/Kabul')))->format('Y-m-d');
if (!is_array($row) || ($row['approved'] ?? false)!==true || ($row['currency'] ?? '')!=='USD'
    || ($row['month'] ?? null)!==$month || $month<substr($today,0,7)
    || !is_string($row['valid_until'] ?? null) || !preg_match('/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/D',$row['valid_until'])
    || $row['valid_until']<$today
    || !is_int($row['low'] ?? null) || !is_int($row['high'] ?? null)
    || $row['low']<1 || $row['high']<$row['low'] || $row['high']>1000000) byot_review();
byot_reply(['status'=>'estimated','currency'=>'USD','low'=>$row['low'],'high'=>$row['high']]);
