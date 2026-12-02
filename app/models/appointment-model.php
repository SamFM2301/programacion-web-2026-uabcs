<?php

// DISPONIBILIDAD
function findBookedTimes(int $psychologistId, string $startDate, string $endDate): array
{
    $statement = getConnection()->prepare(
        "SELECT appointment_date, TIME_FORMAT(start_time, '%H:%i') AS start_time
         FROM appointments
         WHERE psychologist_id = ?
           AND appointment_date BETWEEN ? AND ?
           AND status = 'scheduled'"
    );
    $statement->execute([$psychologistId, $startDate, $endDate]);

    return $statement->fetchAll();
}

function patientHasAppointmentAt(int $patientId, string $date, string $time): bool
{
    $statement = getConnection()->prepare(
        "SELECT COUNT(*)
         FROM appointments
         WHERE patient_id = ?
           AND appointment_date = ?
           AND start_time = ?
           AND status = 'scheduled'"
    );
    $statement->execute([$patientId, $date, $time]);

    return (int) $statement->fetchColumn() > 0;
}

// AGENDAR
function bookAppointment(array $appointment): array
{
    $pdo = getConnection();
    $statement = $pdo->prepare(
        'CALL sp_book_appointment(?, ?, ?, ?, ?, ?, ?, ?, ?, @appointment_id, @result)'
    );
    $statement->execute([
        $appointment['psychologistId'],
        $appointment['patientId'],
        $appointment['externalName'],
        $appointment['modality'],
        $appointment['date'],
        $appointment['time'],
        $appointment['notes'],
        $appointment['roomCode'],
        env('AES_KEY'),
    ]);
    $statement->closeCursor();

    $output = $pdo->query('SELECT @appointment_id AS appointment_id, @result AS result');

    return $output->fetch();
}

function findAppointmentDetails(int $appointmentId): ?array
{
    $statement = getConnection()->prepare(
        'SELECT * FROM vw_appointment_details WHERE appointment_id = ?'
    );
    $statement->execute([$appointmentId]);
    $appointment = $statement->fetch();

    if ($appointment === false) {
        return null;
    }

    return $appointment;
}

// CITAS DEL PACIENTE
function findPatientAppointments(int $patientId): array
{
    $statement = getConnection()->prepare(
        'SELECT *, CAST(AES_DECRYPT(patient_notes, ?) AS CHAR) AS notes
         FROM vw_appointment_details
         WHERE patient_id = ?
         ORDER BY appointment_date, start_time'
    );
    $statement->execute([env('AES_KEY'), $patientId]);

    return $statement->fetchAll();
}

function findAppointmentById(int $appointmentId): ?array
{
    $statement = getConnection()->prepare(
        'SELECT id, psychologist_id, patient_id, status, appointment_date, start_time
         FROM appointments
         WHERE id = ?'
    );
    $statement->execute([$appointmentId]);
    $appointment = $statement->fetch();

    if ($appointment === false) {
        return null;
    }

    return $appointment;
}

// CANCELAR
function cancelAppointment(int $appointmentId, string $reason): void
{
    $statement = getConnection()->prepare(
        "UPDATE appointments
         SET status = 'cancelled', cancellation_reason = ?
         WHERE id = ? AND status = 'scheduled'"
    );
    $statement->execute([$reason, $appointmentId]);
}

// CITAS DEL PSICOLOGO
function findPsychologistAppointments(int $psychologistId): array
{
    $key = env('AES_KEY');
    $statement = getConnection()->prepare(
        'SELECT *,
           CAST(AES_DECRYPT(patient_phone, ?) AS CHAR) AS phone,
           CAST(AES_DECRYPT(patient_notes, ?) AS CHAR) AS notes
         FROM vw_appointment_details
         WHERE psychologist_id = ?
         ORDER BY appointment_date, start_time'
    );
    $statement->execute([$key, $key, $psychologistId]);

    return $statement->fetchAll();
}
