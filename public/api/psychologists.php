<?php

require __DIR__ . '/../../app/bootstrap.php';

// RUTAS
try {
    $action = $_GET['action'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method !== 'GET') {
        sendNotFound();
    }

    if ($action === 'filters') {
        listFilters();
    } elseif ($action === 'recommended') {
        listRecommended();
    } elseif ($action === '' && isset($_GET['id'])) {
        showPsychologist();
    } elseif ($action === '') {
        listPsychologists();
    } else {
        sendNotFound();
    }
} catch (Throwable $error) {
    sendServerError($error);
}
