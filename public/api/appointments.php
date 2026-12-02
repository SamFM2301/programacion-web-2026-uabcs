<?php

require __DIR__ . '/../../app/bootstrap.php';

// RUTAS
try {
    $action = $_GET['action'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'];

    if ($action === 'availability' && $method === 'GET') {
        showAvailability();
    } elseif ($action === 'booking-data' && $method === 'GET') {
        showBookingData();
    } elseif ($action === 'book' && $method === 'POST') {
        createAppointment();
    } elseif ($action === 'mine' && $method === 'GET') {
        listMyAppointments();
    } elseif ($action === 'cancel' && $method === 'POST') {
        cancelMyAppointment();
    } elseif ($action === 'agenda' && $method === 'GET') {
        listPsychologistAgenda();
    } elseif ($action === 'cancel-external' && $method === 'POST') {
        cancelExternalAppointment();
    } else {
        sendNotFound();
    }
} catch (Throwable $error) {
    sendServerError($error);
}
