<?php

// CONSULTAS DE USUARIOS
function findUserByEmail(string $email): ?array
{
    $statement = getConnection()->prepare(
        'SELECT id, role, full_name, email, password_hash, is_active
         FROM users
         WHERE email = ?'
    );
    $statement->execute([$email]);
    $user = $statement->fetch();

    if ($user === false) {
        return null;
    }

    return $user;
}

function findUserById(int $id): ?array
{
    $statement = getConnection()->prepare(
        'SELECT id, role, full_name, email, is_active
         FROM users
         WHERE id = ?'
    );
    $statement->execute([$id]);
    $user = $statement->fetch();

    if ($user === false) {
        return null;
    }

    return $user;
}

function createPatient(string $fullName, string $email, string $phone, string $passwordHash): int
{
    $pdo = getConnection();
    $statement = $pdo->prepare(
        "INSERT INTO users (role, full_name, email, phone, password_hash)
         VALUES ('patient', ?, ?, AES_ENCRYPT(?, ?), ?)"
    );
    $statement->execute([$fullName, $email, $phone, env('AES_KEY'), $passwordHash]);

    return (int) $pdo->lastInsertId();
}

function findUserPhone(int $id): string
{
    $statement = getConnection()->prepare(
        'SELECT CAST(AES_DECRYPT(phone, ?) AS CHAR) FROM users WHERE id = ?'
    );
    $statement->execute([env('AES_KEY'), $id]);

    return (string) $statement->fetchColumn();
}

function findPasswordHashById(int $id): string
{
    $statement = getConnection()->prepare('SELECT password_hash FROM users WHERE id = ?');
    $statement->execute([$id]);

    return (string) $statement->fetchColumn();
}
