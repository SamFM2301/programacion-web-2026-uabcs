<?php

// CONSULTAS DEL CATALOGO
function findPsychologists(array $filters): array
{
    $sql = 'SELECT * FROM vw_psychologist_catalog';
    $conditions = [];
    $params = [];

    if ($filters['name'] !== '') {
        $conditions[] = 'full_name LIKE ?';
        $params[] = '%' . $filters['name'] . '%';
    }

    if ($filters['specialty'] !== null) {
        $conditions[] = 'specialty_id = ?';
        $params[] = $filters['specialty'];
    }

    if ($filters['city'] !== null) {
        $conditions[] = 'city_id = ?';
        $params[] = $filters['city'];
    }

    if ($filters['modality'] === 'online') {
        $conditions[] = 'offers_online = 1';
    } elseif ($filters['modality'] === 'in_person') {
        $conditions[] = 'offers_in_person = 1';
    }

    if ($filters['minPrice'] !== null) {
        $conditions[] = 'session_price >= ?';
        $params[] = $filters['minPrice'];
    }

    if ($filters['maxPrice'] !== null) {
        $conditions[] = 'session_price <= ?';
        $params[] = $filters['maxPrice'];
    }

    if (count($conditions) > 0) {
        $sql .= ' WHERE ' . implode(' AND ', $conditions);
    }

    $sql .= ' ORDER BY full_name';

    $statement = getConnection()->prepare($sql);
    $statement->execute($params);

    return $statement->fetchAll();
}

function findPsychologistById(int $id): ?array
{
    $statement = getConnection()->prepare(
        'SELECT * FROM vw_psychologist_catalog WHERE psychologist_id = ?'
    );
    $statement->execute([$id]);
    $psychologist = $statement->fetch();

    if ($psychologist === false) {
        return null;
    }

    return $psychologist;
}

function findRecommendedPsychologists(int $id, int $specialtyId, int $cityId): array
{
    $statement = getConnection()->prepare(
        'SELECT * FROM vw_psychologist_catalog
         WHERE psychologist_id <> ?
           AND (specialty_id = ? OR city_id = ?)
         ORDER BY specialty_id = ? DESC, full_name
         LIMIT 3'
    );
    $statement->execute([$id, $specialtyId, $cityId, $specialtyId]);

    return $statement->fetchAll();
}

// CATALOGOS PARA LOS FILTROS
function findAllSpecialties(): array
{
    $statement = getConnection()->prepare('SELECT id, name FROM specialties ORDER BY name');
    $statement->execute();

    return $statement->fetchAll();
}

function findAllCities(): array
{
    $statement = getConnection()->prepare('SELECT id, name FROM cities ORDER BY name');
    $statement->execute();

    return $statement->fetchAll();
}

function findPsychologistIdByUserId(int $userId): int
{
    $statement = getConnection()->prepare('SELECT id FROM psychologists WHERE user_id = ?');
    $statement->execute([$userId]);

    return (int) $statement->fetchColumn();
}
