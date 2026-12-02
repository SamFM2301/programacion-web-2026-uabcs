<?php

require __DIR__ . '/../../app/bootstrap.php';

// RUTAS
try {
    $action = $_GET['action'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'];

    if ($action === 'register' && $method === 'POST') {
        registerPatient();
    } elseif ($action === 'login' && $method === 'POST') {
        login();
    } elseif ($action === 'logout' && $method === 'POST') {
        logout();
    } elseif ($action === 'me' && $method === 'GET') {
        showCurrentUser();
    } else {
        sendNotFound();
    }
} catch (Throwable $error) {
    sendServerError($error);
}
