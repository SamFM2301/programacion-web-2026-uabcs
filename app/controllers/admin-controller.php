<?php

// FORMATO DE RESPUESTA
function formatAdminPsychologist(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'fullName' => $row['full_name'],
        'email' => $row['email'],
        'isActive' => (int) $row['is_active'] === 1,
        'specialtyId' => (int) $row['specialty_id'],
        'specialty' => $row['specialty_name'],
        'cityId' => (int) $row['city_id'],
        'city' => $row['city_name'],
        'description' => $row['description'],
        'price' => (float) $row['session_price'],
        'offersOnline' => (int) $row['offers_online'] === 1,
        'offersInPerson' => (int) $row['offers_in_person'] === 1,
        'officeAddress' => $row['office_address'],
        'totalAppointments' => (int) $row['total_appointments'],
    ];
}

// VALIDACIONES
function findRequestedAdminPsychologist(string $value): array
{
    if (!isValidId($value)) {
        sendJson(400, ['error' => 'El especialista que elegiste no es válido.']);
    }

    $psychologist = findAdminPsychologistById((int) $value);

    if ($psychologist === null) {
        sendJson(404, ['error' => 'No encontramos a este especialista.']);
    }

    return $psychologist;
}

function validatePsychologistData(array $data): array
{
    $errors = [];
    $nameLength = mb_strlen($data['fullName']);
    $descriptionLength = mb_strlen($data['description']);
    $addressLength = mb_strlen($data['officeAddress']);

    if ($nameLength < 3 || $nameLength > 100) {
        $errors['fullName'] = 'Escribe un nombre de 3 a 100 caracteres.';
    }

    if (!isValidId($data['specialtyId']) || !specialtyExists((int) $data['specialtyId'])) {
        $errors['specialtyId'] = 'Elige una especialidad de la lista.';
    }

    if (!isValidId($data['cityId']) || !cityExists((int) $data['cityId'])) {
        $errors['cityId'] = 'Elige una ciudad de la lista.';
    }

    if (!is_numeric($data['price']) || (float) $data['price'] < 100 || (float) $data['price'] > 5000) {
        $errors['price'] = 'Escribe un costo entre $100 y $5,000 MXN.';
    }

    if (!$data['offersOnline'] && !$data['offersInPerson']) {
        $errors['offersOnline'] = 'Elige al menos una modalidad.';
    }

    if ($addressLength < 5 || $addressLength > 255) {
        $errors['officeAddress'] = 'Escribe una dirección de 5 a 255 caracteres.';
    }

    if ($descriptionLength < 20 || $descriptionLength > 1000) {
        $errors['description'] = 'Escribe una descripción de 20 a 1000 caracteres.';
    }

    return $errors;
}

// CONSULTAS
function showSummary(): void
{
    requireRole(['admin']);
    sendJson(200, ['summary' => countSummary()]);
}

function listAdminPsychologists(): void
{
    requireRole(['admin']);
    $psychologists = [];

    foreach (findAdminPsychologists() as $row) {
        $psychologists[] = formatAdminPsychologist($row);
    }

    sendJson(200, [
        'psychologists' => $psychologists,
        'specialties' => findAllSpecialties(),
        'cities' => findAllCities(),
    ]);
}

function listPsychologistAppointments(): void
{
    requireRole(['admin']);
    $psychologist = findRequestedAdminPsychologist(cleanText($_GET['psychologist'] ?? ''));
    $appointments = [];

    foreach (findAppointmentsByPsychologist((int) $psychologist['id']) as $row) {
        $appointments[] = [
            'id' => (int) $row['appointment_id'],
            'patientName' => $row['patient_name'],
            'isExternal' => $row['patient_id'] === null,
            'modality' => $row['modality'],
            'date' => $row['appointment_date'],
            'time' => substr($row['start_time'], 0, 5),
            'status' => $row['display_status'],
            'cancellationReason' => $row['cancellation_reason'],
        ];
    }

    sendJson(200, [
        'psychologistName' => $psychologist['full_name'],
        'appointments' => $appointments,
    ]);
}

function listAppointmentLogs(): void
{
    requireRole(['admin']);
    $logs = [];

    foreach (findAppointmentLogs() as $row) {
        $logs[] = [
            'id' => (int) $row['id'],
            'appointmentId' => (int) $row['appointment_id'],
            'date' => $row['appointment_date'],
            'time' => substr($row['start_time'], 0, 5),
            'changedAt' => $row['changed_at'],
            'psychologistName' => $row['psychologist_name'],
            'patientName' => $row['patient_name'],
            'reason' => $row['cancellation_reason'],
        ];
    }

    sendJson(200, ['logs' => $logs]);
}

// EDITAR
function editPsychologist(): void
{
    requireRole(['admin']);
    $body = readJsonBody();
    $psychologist = findRequestedAdminPsychologist(cleanText($body['psychologistId'] ?? ''));

    if ((int) $psychologist['is_active'] !== 1) {
        sendJson(409, ['error' => 'Este especialista está desactivado y ya no se puede editar.']);
    }

    $data = [
        'fullName' => cleanText($body['fullName'] ?? ''),
        'specialtyId' => cleanText($body['specialtyId'] ?? ''),
        'cityId' => cleanText($body['cityId'] ?? ''),
        'price' => cleanText($body['price'] ?? ''),
        'offersOnline' => ($body['offersOnline'] ?? false) === true,
        'offersInPerson' => ($body['offersInPerson'] ?? false) === true,
        'officeAddress' => cleanText($body['officeAddress'] ?? ''),
        'description' => cleanText($body['description'] ?? ''),
    ];

    $errors = validatePsychologistData($data);

    if (count($errors) > 0) {
        sendJson(422, ['error' => 'Revisa los datos marcados.', 'fields' => $errors]);
    }

    updatePsychologist($psychologist, [
        'fullName' => $data['fullName'],
        'specialtyId' => (int) $data['specialtyId'],
        'cityId' => (int) $data['cityId'],
        'price' => (float) $data['price'],
        'offersOnline' => (int) $data['offersOnline'],
        'offersInPerson' => (int) $data['offersInPerson'],
        'officeAddress' => $data['officeAddress'],
        'description' => $data['description'],
    ]);

    sendJson(200, ['message' => 'Los datos del especialista se guardaron.']);
}

// DESACTIVAR
function removePsychologist(): void
{
    $admin = requireRole(['admin']);
    $body = readJsonBody();
    $psychologist = findRequestedAdminPsychologist(cleanText($body['psychologistId'] ?? ''));
    $password = $body['password'] ?? '';

    if (!is_string($password) || $password === '') {
        sendJson(422, ['error' => 'Escribe tu contraseña para confirmar.']);
    }

    if (!password_verify($password, findPasswordHashById($admin['id']))) {
        sendJson(422, ['error' => 'La contraseña no es correcta. No se desactivó al especialista.']);
    }

    if ((int) $psychologist['is_active'] !== 1) {
        sendJson(409, ['error' => 'Este especialista ya estaba desactivado.']);
    }

    $cancelled = deactivatePsychologist($psychologist);

    sendJson(200, [
        'message' => 'El especialista fue desactivado.',
        'cancelledAppointments' => $cancelled,
    ]);
}
