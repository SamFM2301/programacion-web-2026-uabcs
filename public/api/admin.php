<?php

require __DIR__ . '/../../app/bootstrap.php';

// RUTAS
try {
    $action = $_GET['action'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'];

    if ($action === 'summary' && $method === 'GET') {
        showSummary();
    } elseif ($action === 'psychologists' && $method === 'GET') {
        listAdminPsychologists();
    } elseif ($action === 'appointments' && $method === 'GET') {
        listPsychologistAppointments();
    } elseif ($action === 'logs' && $method === 'GET') {
        listAppointmentLogs();
    } elseif ($action === 'update' && $method === 'POST') {
        editPsychologist();
    } elseif ($action === 'deactivate' && $method === 'POST') {
        removePsychologist();
    } else {
        sendNotFound();
    }
} catch (Throwable $error) {
    sendServerError($error);
}
