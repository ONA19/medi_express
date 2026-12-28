<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, X-API-Key, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$dataFile = dirname(__DIR__, 2) . '/data/medications.json';
$expectedKey = getenv('MEDI_EXPRESS_API_KEY') ?: 'medi-express-secret-key-2026';

$readStore = static function () use ($dataFile): array {
    if (! is_file($dataFile)) {
        return ['data' => [], 'meta' => ['total' => 0, 'last_page' => 1]];
    }
    $decoded = json_decode((string) file_get_contents($dataFile), true);
    if (! is_array($decoded) || ! is_array($decoded['data'] ?? null)) {
        return ['data' => [], 'meta' => ['total' => 0, 'last_page' => 1]];
    }

    return $decoded;
};

$writeStore = static function (array $items) use ($dataFile): void {
    $dir = dirname($dataFile);
    if (! is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $payload = [
        'data' => array_values($items),
        'meta' => [
            'total' => count($items),
            'last_page' => 1,
            'synced_at' => gmdate('c'),
        ],
    ];
    file_put_contents($dataFile, json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
};

$requireApiKey = static function () use ($expectedKey): void {
    $provided = $_SERVER['HTTP_X_API_KEY'] ?? '';
    if ($provided === '' && isset($_SERVER['HTTP_AUTHORIZATION']) && str_starts_with($_SERVER['HTTP_AUTHORIZATION'], 'Bearer ')) {
        $provided = substr($_SERVER['HTTP_AUTHORIZATION'], 7);
    }
    if (! hash_equals($expectedKey, (string) $provided)) {
        http_response_code(401);
        echo json_encode(['message' => 'Unauthorized.']);
        exit;
    }
};

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $store = $readStore();
    $items = $store['data'];

    $includeInactive = ! empty($_GET['include_inactive']);
    if (! $includeInactive) {
        $items = array_filter($items, static fn (array $m): bool => ($m['is_active'] ?? true) === true);
    }

    if (! empty($_GET['in_stock'])) {
        $items = array_filter($items, static fn (array $m): bool => (int) ($m['stock_quantity'] ?? 0) > 0);
    }

    if (! empty($_GET['category'])) {
        $cat = (string) $_GET['category'];
        $items = array_filter($items, static fn (array $m): bool => ($m['category'] ?? '') === $cat);
    }

    if (! empty($_GET['search'])) {
        $q = mb_strtolower(trim((string) $_GET['search']));
        $items = array_filter($items, static function (array $m) use ($q): bool {
            $haystack = mb_strtolower(implode(' ', [
                $m['name'] ?? '',
                $m['generic_name'] ?? '',
                $m['sku'] ?? '',
                $m['category'] ?? '',
            ]));

            return str_contains($haystack, $q);
        });
    }

    $items = array_values($items);
    $total = count($items);
    $perPage = max(1, min(100, (int) ($_GET['per_page'] ?? 100)));
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $lastPage = max(1, (int) ceil($total / $perPage));
    $slice = array_slice($items, ($page - 1) * $perPage, $perPage);

    echo json_encode([
        'data' => $slice,
        'meta' => [
            'current_page' => $page,
            'last_page' => $lastPage,
            'per_page' => $perPage,
            'total' => $total,
        ],
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$requireApiKey();

$store = $readStore();
$items = $store['data'];
$rawBody = file_get_contents('php://input');
$input = is_string($rawBody) && $rawBody !== '' ? (json_decode($rawBody, true) ?: $_POST) : $_POST;
$overrideMethod = strtoupper((string) ($input['_method'] ?? ''));
if ($method === 'POST' && in_array($overrideMethod, ['PATCH', 'PUT', 'DELETE'], true)) {
    $method = $overrideMethod;
}

$idParam = isset($_GET['id']) ? (int) $_GET['id'] : null;
if ($idParam === null && preg_match('#/medications/(\d+)#', $_SERVER['REQUEST_URI'] ?? '', $m)) {
    $idParam = (int) $m[1];
}

if ($method === 'POST') {
    $nextId = 1;
    foreach ($items as $item) {
        $nextId = max($nextId, ((int) ($item['id'] ?? 0)) + 1);
    }

    $newItem = [
        'id' => $nextId,
        'sku' => (string) ($input['sku'] ?? 'SKU-' . $nextId),
        'name' => (string) ($input['name'] ?? ''),
        'generic_name' => $input['generic_name'] ?? null,
        'category' => (string) ($input['category'] ?? 'Autres'),
        'dosage' => $input['dosage'] ?? null,
        'form' => $input['form'] ?? null,
        'description' => $input['description'] ?? null,
        'price' => (float) ($input['price'] ?? 0),
        'stock_quantity' => (int) ($input['stock_quantity'] ?? 0),
        'low_stock_threshold' => (int) ($input['low_stock_threshold'] ?? 10),
        'requires_prescription' => (bool) ($input['requires_prescription'] ?? false),
        'expires_at' => $input['expires_at'] ?? null,
        'manufacturer' => $input['manufacturer'] ?? null,
        'image_url' => $input['image_url'] ?? null,
        'is_active' => (bool) ($input['is_active'] ?? true),
    ];

    $items[] = $newItem;
    $writeStore($items);
    http_response_code(201);
    echo json_encode(['data' => $newItem], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($method === 'PATCH' || $method === 'PUT') && $idParam !== null) {
    foreach ($items as $idx => $item) {
        if ((int) ($item['id'] ?? 0) === $idParam) {
            foreach (['sku', 'name', 'generic_name', 'category', 'dosage', 'form', 'description', 'expires_at', 'manufacturer', 'image_url'] as $field) {
                if (array_key_exists($field, $input)) {
                    $items[$idx][$field] = $input[$field];
                }
            }
            if (array_key_exists('price', $input)) {
                $items[$idx]['price'] = (float) $input['price'];
            }
            if (array_key_exists('stock_quantity', $input)) {
                $items[$idx]['stock_quantity'] = (int) $input['stock_quantity'];
            }
            if (array_key_exists('requires_prescription', $input)) {
                $items[$idx]['requires_prescription'] = (bool) $input['requires_prescription'];
            }
            if (array_key_exists('is_active', $input)) {
                $items[$idx]['is_active'] = (bool) $input['is_active'];
            }
            $writeStore($items);
            echo json_encode(['data' => $items[$idx]], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            exit;
        }
    }

    http_response_code(404);
    echo json_encode(['message' => 'Not found.']);
    exit;
}

if ($method === 'DELETE' && $idParam !== null) {
    $filtered = array_values(array_filter($items, static fn (array $item): bool => (int) ($item['id'] ?? 0) !== $idParam));
    $writeStore($filtered);
    http_response_code(204);
    exit;
}

http_response_code(405);
echo json_encode(['message' => 'Method not allowed.']);
