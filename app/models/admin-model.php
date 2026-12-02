<?php

// CONTADORES
function countSummary(): array
{
    $pdo = getConnection();

    $psychologists = $pdo->prepare(
        "SELECT COUNT(*) FROM users WHERE role = 'psychologist' AND is_active = 1"
    );
    $psychologists->execute();

    $upcoming = $pdo->prepare(
        "SELECT COUNT(*) FROM appointments
         WHERE status = 'scheduled' AND TIMESTAMP(appointment_date, start_time) > NOW()"
    );
    $upcoming->execute();

    $cancelled = $pdo->prepare("SELECT COUNT(*) FROM appointments WHERE status = 'cancelled'");
    $cancelled->execute();

    return [
        'activePsychologists' => (int) $psychologists->fetchColumn(),
        'upcomingAppointments' => (int) $upcoming->fetchColumn(),
        'cancelledAppointments' => (int) $cancelled->fetchColumn(),
    ];
}

// PSICOLOGOS
function findAdminPsychologists(): array
{
    $statement = getConnection()->prepare(
        'SELECT p.id, p.user_id, u.full_name, u.email, u.is_active,
           p.specialty_id, s.name AS specialty_name, p.city_id, c.name AS city_name,
           p.description, p.session_price, p.offers_online, p.offers_in_person,
           p.office_address, COUNT(a.id) AS total_appointments
         FROM psychologists p
         JOIN users u ON u.id = p.user_id
         JOIN specialties s ON s.id = p.specialty_id
         JOIN cities c ON c.id = p.city_id
         LEFT JOIN appointments a ON a.psychologist_id = p.id
         GROUP BY p.id, p.user_id, u.full_name, u.email, u.is_active,
           p.specialty_id, s.name, p.city_id, c.name,
           p.description, p.session_price, p.offers_online, p.offers_in_person, p.office_address
         ORDER BY u.is_active DESC, u.full_name'
    );
    $statement->execute();

    return $statement->fetchAll();
}

function findAdminPsychologistById(int $id): ?array
{
    $statement = getConnection()->prepare(
        'SELECT p.id, p.user_id, u.full_name, u.is_active
         FROM psychologists p
         JOIN users u ON u.id = p.user_id
         WHERE p.id = ?'
    );
    $statement->execute([$id]);
    $psychologist = $statement->fetch();

    if ($psychologist === false) {
        return null;
    }

    return $psychologist;
}

function findAppointmentsByPsychologist(int $psychologistId): array
{
    $statement = getConnection()->prepare(
        'SELECT appointment_id, patient_id, patient_name, modality, appointment_date,
           start_time, display_status, cancellation_reason
         FROM vw_appointment_details
         WHERE psychologist_id = ?
         ORDER BY appointment_date DESC, start_time DESC'
    );
    $statement->execute([$psychologistId]);

    return $statement->fetchAll();
}

function specialtyExists(int $id): bool
{
    $statement = getConnection()->prepare('SELECT COUNT(*) FROM specialties WHERE id = ?');
    $statement->execute([$id]);

    return (int) $statement->fetchColumn() > 0;
}

function cityExists(int $id): bool
{
    $statement = getConnection()->prepare('SELECT COUNT(*) FROM cities WHERE id = ?');
    $statement->execute([$id]);

    return (int) $statement->fetchColumn() > 0;
}

// EDITAR
function updatePsychologist(array $psychologist, array $data): void
{
    $pdo = getConnection();

    $user = $pdo->prepare('UPDATE users SET full_name = ? WHERE id = ?');
    $user->execute([$data['fullName'], $psychologist['user_id']]);

    $profile = $pdo->prepare(
        'UPDATE psychologists
         SET specialty_id = ?, city_id = ?, description = ?, session_price = ?,
           offers_online = ?, offers_in_person = ?, office_address = ?
         WHERE id = ?'
    );
    $profile->execute([
        $data['specialtyId'],
        $data['cityId'],
        $data['description'],
        $data['price'],
        $data['offersOnline'],
        $data['offersInPerson'],
        $data['officeAddress'],
        $psychologist['id'],
    ]);
}

// DESACTIVAR
function deactivatePsychologist(array $psychologist): int
{
    $pdo = getConnection();
    $pdo->beginTransaction();

    try {
        $appointments = $pdo->prepare(
            "UPDATE appointments
             SET status = 'cancelled', cancellation_reason = 'El especialista ya no está disponible'
             WHERE psychologist_id = ?
               AND status = 'scheduled'
               AND TIMESTAMP(appointment_date, start_time) > NOW()"
        );
        $appointments->execute([$psychologist['id']]);

        $user = $pdo->prepare('UPDATE users SET is_active = 0 WHERE id = ?');
        $user->execute([$psychologist['user_id']]);

        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }

    return $appointments->rowCount();
}

// BITACORA
function findAppointmentLogs(): array
{
    $statement = getConnection()->prepare(
        'SELECT l.id, l.appointment_id, l.appointment_date, l.start_time, l.changed_at,
           d.psychologist_name, d.patient_name, d.cancellation_reason
         FROM appointment_logs l
         JOIN vw_appointment_details d ON d.appointment_id = l.appointment_id
         ORDER BY l.changed_at DESC, l.id DESC
         LIMIT 50'
    );
    $statement->execute();

    return $statement->fetchAll();
}
