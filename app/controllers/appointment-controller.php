<?php

// FECHAS Y HORARIOS
function getWeekStart(int $week): DateTime
{
    $monday = new DateTime('today');
    $dayNumber = (int) $monday->format('N');
    $monday->modify('-' . ($dayNumber - 1) . ' days');
    $monday->modify('+' . ($week * 7) . ' days');

    return $monday;
}

function buildDaySlots(string $date, array $bookedTimes): array
{
    $dayNumber = (int) date('N', strtotime($date));
    $hours = BUSINESS_HOURS[$dayNumber];
    $slots = [];

    if ($hours['open'] === null) {
        return $slots;
    }

    $start = strtotime($date . ' ' . $hours['open']);
    $close = strtotime($date . ' ' . $hours['close']);
    $sessionSeconds = SESSION_MINUTES * 60;

    while ($start + $sessionSeconds <= $close) {
        $time = date('H:i', $start);
        $available = $start > time() && !in_array($time, $bookedTimes, true);

        $slots[] = ['time' => $time, 'available' => $available];
        $start += $sessionSeconds;
    }

    return $slots;
}

function generateRoomCode(): string
{
    $letters = 'abcdefghijklmnopqrstuvwxyz';
    $code = '';

    for ($i = 0; $i < 10; $i++) {
        $code .= $letters[random_int(0, 25)];
    }

    return substr($code, 0, 3) . '-' . substr($code, 3, 4) . '-' . substr($code, 7, 3);
}

// VALIDACIONES
function findBookingPsychologist(string $value): array
{
    if (!isValidId($value)) {
        sendJson(400, ['error' => 'El especialista que elegiste no es válido.']);
    }

    $psychologist = findPsychologistById((int) $value);

    if ($psychologist === null) {
        sendJson(404, ['error' => 'No encontramos a este especialista. Es posible que ya no esté disponible.']);
    }

    return $psychologist;
}

function checkOwnAgenda(array $user, int $psychologistId): void
{
    if ($user['role'] !== 'psychologist') {
        return;
    }

    if (findPsychologistIdByUserId($user['id']) !== $psychologistId) {
        sendJson(403, ['error' => 'Solo puedes agendar citas externas en tu propia agenda.']);
    }
}

function isValidDate(string $value): bool
{
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) !== 1) {
        return false;
    }

    $parts = explode('-', $value);

    return checkdate((int) $parts[1], (int) $parts[2], (int) $parts[0]);
}

function isOpenSlot(string $date, string $time): bool
{
    foreach (buildDaySlots($date, []) as $slot) {
        if ($slot['time'] === $time) {
            return true;
        }
    }

    return false;
}

function validateBookingData(array $data, array $psychologist, array $user): array
{
    $errors = [];
    $lastDay = getWeekStart(BOOKING_WEEKS)->format('Y-m-d');

    if ($data['modality'] === 'online' && (int) $psychologist['offers_online'] !== 1) {
        $errors['modality'] = 'Este especialista no atiende en línea.';
    } elseif ($data['modality'] === 'in_person' && (int) $psychologist['offers_in_person'] !== 1) {
        $errors['modality'] = 'Este especialista no atiende de forma presencial.';
    } elseif (!in_array($data['modality'], ['online', 'in_person'], true)) {
        $errors['modality'] = 'Elige cómo quieres tu sesión.';
    }

    if (!isValidDate($data['date']) || preg_match('/^\d{2}:\d{2}$/', $data['time']) !== 1) {
        $errors['slot'] = 'Elige un día y una hora para tu cita.';
    } elseif ($data['date'] >= $lastDay || !isOpenSlot($data['date'], $data['time'])) {
        $errors['slot'] = 'Ese horario no está disponible. Elige otro.';
    }

    if (mb_strlen($data['notes']) > 500) {
        $errors['notes'] = 'Escribe un motivo de máximo 500 caracteres.';
    }

    if ($user['role'] === 'psychologist') {
        $length = mb_strlen($data['externalName']);

        if ($length < 3 || $length > 100) {
            $errors['externalName'] = 'Escribe el nombre del paciente (de 3 a 100 caracteres).';
        }
    }

    return $errors;
}

// FORMATO DE RESPUESTA
function formatAppointment(array $row): array
{
    return [
        'id' => (int) $row['appointment_id'],
        'psychologistName' => $row['psychologist_name'],
        'specialty' => $row['specialty_name'],
        'patientName' => $row['patient_name'],
        'modality' => $row['modality'],
        'date' => $row['appointment_date'],
        'time' => substr($row['start_time'], 0, 5),
        'price' => (float) $row['session_price'],
        'roomCode' => $row['room_code'],
        'officeAddress' => $row['office_address'],
    ];
}

// CONSULTAS
function showAvailability(): void
{
    $psychologist = findBookingPsychologist(cleanText($_GET['psychologist'] ?? ''));
    $week = cleanText($_GET['week'] ?? '0');

    if (!ctype_digit($week) || (int) $week >= BOOKING_WEEKS) {
        sendJson(422, ['error' => 'Solo puedes agendar en las próximas ' . BOOKING_WEEKS . ' semanas.']);
    }

    $monday = getWeekStart((int) $week);
    $sunday = clone $monday;
    $sunday->modify('+6 days');

    $booked = [];
    $rows = findBookedTimes(
        (int) $psychologist['psychologist_id'],
        $monday->format('Y-m-d'),
        $sunday->format('Y-m-d')
    );

    foreach ($rows as $row) {
        $booked[$row['appointment_date']][] = $row['start_time'];
    }

    $days = [];
    $day = clone $monday;

    for ($i = 1; $i <= 7; $i++) {
        $date = $day->format('Y-m-d');

        $days[] = [
            'date' => $date,
            'dayName' => BUSINESS_HOURS[$i]['day'],
            'slots' => buildDaySlots($date, $booked[$date] ?? []),
        ];

        $day->modify('+1 day');
    }

    sendJson(200, [
        'week' => (int) $week,
        'lastWeek' => BOOKING_WEEKS - 1,
        'days' => $days,
    ]);
}

function showBookingData(): void
{
    $user = requireRole(['patient', 'psychologist']);
    $psychologist = findBookingPsychologist(cleanText($_GET['psychologist'] ?? ''));

    checkOwnAgenda($user, (int) $psychologist['psychologist_id']);

    $phone = '';

    if ($user['role'] === 'patient') {
        $phone = findUserPhone($user['id']);
    }

    sendJson(200, [
        'psychologist' => formatPsychologist($psychologist),
        'user' => [
            'fullName' => $user['fullName'],
            'phone' => $phone,
            'role' => $user['role'],
        ],
        'sessionMinutes' => SESSION_MINUTES,
    ]);
}

// AGENDAR
function createAppointment(): void
{
    $user = requireRole(['patient', 'psychologist']);
    $body = readJsonBody();
    $psychologist = findBookingPsychologist(cleanText($body['psychologistId'] ?? ''));
    $psychologistId = (int) $psychologist['psychologist_id'];

    checkOwnAgenda($user, $psychologistId);

    $data = [
        'modality' => cleanText($body['modality'] ?? ''),
        'date' => cleanText($body['date'] ?? ''),
        'time' => cleanText($body['time'] ?? ''),
        'notes' => cleanText($body['notes'] ?? ''),
        'externalName' => cleanText($body['externalName'] ?? ''),
    ];

    $errors = validateBookingData($data, $psychologist, $user);

    if (count($errors) > 0) {
        sendJson(422, ['error' => 'Revisa los datos marcados.', 'fields' => $errors]);
    }

    if (strtotime($data['date'] . ' ' . $data['time']) <= time()) {
        sendJson(422, [
            'error' => 'Ese horario ya pasó. Elige otro.',
            'fields' => ['slot' => 'Ese horario ya pasó. Elige otro.'],
        ]);
    }

    $patientId = null;
    $externalName = null;

    if ($user['role'] === 'patient') {
        $patientId = $user['id'];
    } else {
        $externalName = $data['externalName'];
    }

    if ($patientId !== null && patientHasAppointmentAt($patientId, $data['date'], $data['time'])) {
        sendJson(409, [
            'error' => 'Ya tienes otra cita agendada a esa hora. Elige otro horario.',
            'fields' => ['slot' => 'Ya tienes otra cita agendada a esa hora.'],
        ]);
    }

    $notes = null;

    if ($data['notes'] !== '') {
        $notes = $data['notes'];
    }

    $result = bookAppointment([
        'psychologistId' => $psychologistId,
        'patientId' => $patientId,
        'externalName' => $externalName,
        'modality' => $data['modality'],
        'date' => $data['date'],
        'time' => $data['time'],
        'notes' => $notes,
        'roomCode' => generateRoomCode(),
    ]);

    if ($result['result'] === 'SLOT_TAKEN') {
        sendJson(409, [
            'error' => 'Ese horario acaba de ser ocupado, elige otro.',
            'code' => 'SLOT_TAKEN',
            'fields' => ['slot' => 'Ese horario acaba de ser ocupado, elige otro.'],
        ]);
    }

    $appointment = findAppointmentDetails((int) $result['appointment_id']);

    sendJson(201, ['appointment' => formatAppointment($appointment)]);
}

// MIS CITAS
function getAppointmentTime(array $row): int
{
    return strtotime($row['appointment_date'] . ' ' . $row['start_time']);
}

function canCancelAppointment(array $row): bool
{
    $hoursLeft = (getAppointmentTime($row) - time()) / 3600;

    return $row['status'] === 'scheduled' && $hoursLeft >= CANCEL_LIMIT_HOURS;
}

function listMyAppointments(): void
{
    $user = requireRole(['patient']);
    $rows = findPatientAppointments($user['id']);
    $appointments = [];

    foreach ($rows as $row) {
        $appointment = formatAppointment($row);
        $appointment['psychologistId'] = (int) $row['psychologist_id'];
        $appointment['status'] = $row['display_status'];
        $appointment['cancellationReason'] = $row['cancellation_reason'];
        $appointment['notes'] = $row['notes'];
        $appointment['canCancel'] = canCancelAppointment($row);

        $appointments[] = $appointment;
    }

    sendJson(200, [
        'appointments' => $appointments,
        'cancelLimitHours' => CANCEL_LIMIT_HOURS,
    ]);
}

function cancelMyAppointment(): void
{
    $user = requireRole(['patient']);
    $body = readJsonBody();
    $id = cleanText($body['appointmentId'] ?? '');

    if (!isValidId($id)) {
        sendJson(400, ['error' => 'La cita que quieres cancelar no es válida.']);
    }

    $appointment = findAppointmentById((int) $id);

    if ($appointment === null || (int) $appointment['patient_id'] !== $user['id']) {
        sendJson(404, ['error' => 'No encontramos esta cita en tu cuenta.']);
    }

    if ($appointment['status'] === 'cancelled') {
        sendJson(409, ['error' => 'Esta cita ya estaba cancelada.']);
    }

    if (getAppointmentTime($appointment) <= time()) {
        sendJson(409, ['error' => 'Esta cita ya pasó y no se puede cancelar.']);
    }

    if (!canCancelAppointment($appointment)) {
        sendJson(422, [
            'error' => 'Solo puedes cancelar con al menos ' . CANCEL_LIMIT_HOURS
                . ' horas de anticipación. Comunícate directamente con tu especialista.',
        ]);
    }

    cancelAppointment((int) $id, 'Cancelada por el paciente');

    sendJson(200, ['message' => 'Tu cita fue cancelada.']);
}

// AGENDA DEL PSICOLOGO
function listPsychologistAgenda(): void
{
    $user = requireRole(['psychologist']);
    $psychologistId = findPsychologistIdByUserId($user['id']);
    $rows = findPsychologistAppointments($psychologistId);
    $appointments = [];

    foreach ($rows as $row) {
        $isExternal = $row['patient_id'] === null;

        $appointment = formatAppointment($row);
        $appointment['status'] = $row['display_status'];
        $appointment['cancellationReason'] = $row['cancellation_reason'];
        $appointment['notes'] = $row['notes'];
        $appointment['phone'] = $row['phone'];
        $appointment['isExternal'] = $isExternal;
        $appointment['canCancel'] = $isExternal
            && $row['status'] === 'scheduled'
            && getAppointmentTime($row) > time();

        $appointments[] = $appointment;
    }

    sendJson(200, [
        'psychologistId' => $psychologistId,
        'appointments' => $appointments,
    ]);
}

function cancelExternalAppointment(): void
{
    $user = requireRole(['psychologist']);
    $body = readJsonBody();
    $id = cleanText($body['appointmentId'] ?? '');

    if (!isValidId($id)) {
        sendJson(400, ['error' => 'La cita que quieres cancelar no es válida.']);
    }

    $appointment = findAppointmentById((int) $id);
    $psychologistId = findPsychologistIdByUserId($user['id']);

    if ($appointment === null || (int) $appointment['psychologist_id'] !== $psychologistId) {
        sendJson(404, ['error' => 'No encontramos esta cita en tu agenda.']);
    }

    if ($appointment['patient_id'] !== null) {
        sendJson(403, ['error' => 'Solo puedes cancelar citas externas. Las citas de pacientes registrados las cancela el paciente.']);
    }

    if ($appointment['status'] === 'cancelled') {
        sendJson(409, ['error' => 'Esta cita ya estaba cancelada.']);
    }

    if (getAppointmentTime($appointment) <= time()) {
        sendJson(409, ['error' => 'Esta cita ya pasó y no se puede cancelar.']);
    }

    cancelAppointment((int) $id, 'Cancelada por el especialista');

    sendJson(200, ['message' => 'La cita fue cancelada.']);
}
