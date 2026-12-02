<?php

// FORMATO DE RESPUESTA
function formatPsychologist(array $row): array
{
    return [
        'id' => (int) $row['psychologist_id'],
        'fullName' => $row['full_name'],
        'specialtyId' => (int) $row['specialty_id'],
        'specialty' => $row['specialty_name'],
        'cityId' => (int) $row['city_id'],
        'city' => $row['city_name'],
        'description' => $row['description'],
        'price' => (float) $row['session_price'],
        'offersOnline' => (int) $row['offers_online'] === 1,
        'offersInPerson' => (int) $row['offers_in_person'] === 1,
        'officeAddress' => $row['office_address'],
        'completedAppointments' => (int) $row['completed_appointments'],
    ];
}

function formatPsychologistList(array $rows): array
{
    $psychologists = [];

    foreach ($rows as $row) {
        $psychologists[] = formatPsychologist($row);
    }

    return $psychologists;
}

function formatSchedule(): array
{
    $schedule = [];

    foreach (BUSINESS_HOURS as $hours) {
        $schedule[] = $hours;
    }

    return $schedule;
}

// VALIDACIONES
function isValidId(string $value): bool
{
    return ctype_digit($value) && (int) $value > 0;
}

function isValidPrice(string $value): bool
{
    return is_numeric($value) && (float) $value >= 0;
}

function readSearchFilters(): array
{
    $name = cleanText($_GET['name'] ?? '');
    $specialty = cleanText($_GET['specialty'] ?? '');
    $city = cleanText($_GET['city'] ?? '');
    $modality = cleanText($_GET['modality'] ?? '');
    $minPrice = cleanText($_GET['minPrice'] ?? '');
    $maxPrice = cleanText($_GET['maxPrice'] ?? '');
    $errors = [];

    if (mb_strlen($name) > 100) {
        $errors['name'] = 'Escribe un nombre de máximo 100 caracteres.';
    }

    if ($specialty !== '' && !isValidId($specialty)) {
        $errors['specialty'] = 'Elige una especialidad de la lista.';
    }

    if ($city !== '' && !isValidId($city)) {
        $errors['city'] = 'Elige una ciudad de la lista.';
    }

    if (!in_array($modality, ['', 'online', 'in_person'], true)) {
        $errors['modality'] = 'Elige una modalidad de la lista.';
    }

    if ($minPrice !== '' && !isValidPrice($minPrice)) {
        $errors['minPrice'] = 'Escribe un precio mínimo de 0 o más.';
    }

    if ($maxPrice !== '' && !isValidPrice($maxPrice)) {
        $errors['maxPrice'] = 'Escribe un precio máximo de 0 o más.';
    }

    if (count($errors) === 0 && $minPrice !== '' && $maxPrice !== '' && (float) $minPrice > (float) $maxPrice) {
        $errors['maxPrice'] = 'El precio máximo debe ser mayor o igual al mínimo.';
    }

    if (count($errors) > 0) {
        sendJson(422, ['error' => 'Revisa los filtros marcados.', 'fields' => $errors]);
    }

    $filters = [
        'name' => $name,
        'specialty' => null,
        'city' => null,
        'modality' => $modality,
        'minPrice' => null,
        'maxPrice' => null,
    ];

    if ($specialty !== '') {
        $filters['specialty'] = (int) $specialty;
    }

    if ($city !== '') {
        $filters['city'] = (int) $city;
    }

    if ($minPrice !== '') {
        $filters['minPrice'] = (float) $minPrice;
    }

    if ($maxPrice !== '') {
        $filters['maxPrice'] = (float) $maxPrice;
    }

    return $filters;
}

// CONSULTAS
function listPsychologists(): void
{
    $filters = readSearchFilters();
    $rows = findPsychologists($filters);

    sendJson(200, ['psychologists' => formatPsychologistList($rows)]);
}

function listFilters(): void
{
    sendJson(200, [
        'specialties' => findAllSpecialties(),
        'cities' => findAllCities(),
    ]);
}

function findRequestedPsychologist(): array
{
    $id = cleanText($_GET['id'] ?? '');

    if (!isValidId($id)) {
        sendJson(400, ['error' => 'El especialista que buscas no es válido.']);
    }

    $psychologist = findPsychologistById((int) $id);

    if ($psychologist === null) {
        sendJson(404, ['error' => 'No encontramos a este especialista. Es posible que ya no esté disponible.']);
    }

    return $psychologist;
}

function showPsychologist(): void
{
    $psychologist = findRequestedPsychologist();

    sendJson(200, [
        'psychologist' => formatPsychologist($psychologist),
        'schedule' => formatSchedule(),
        'sessionMinutes' => SESSION_MINUTES,
    ]);
}

function listRecommended(): void
{
    $psychologist = findRequestedPsychologist();
    $rows = findRecommendedPsychologists(
        (int) $psychologist['psychologist_id'],
        (int) $psychologist['specialty_id'],
        (int) $psychologist['city_id']
    );

    sendJson(200, ['psychologists' => formatPsychologistList($rows)]);
}
