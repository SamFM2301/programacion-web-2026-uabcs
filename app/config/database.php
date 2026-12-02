<?php

// CONEXION A LA BASE DE DATOS
function getConnection(): PDO
{
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;
    }

    $dsn = 'mysql:host=' . env('DB_HOST')
        . ';port=' . env('DB_PORT')
        . ';dbname=' . env('DB_NAME')
        . ';charset=utf8mb4';

    $pdo = new PDO($dsn, env('DB_USER'), env('DB_PASSWORD'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    $pdo->exec("SET time_zone = '-07:00'");

    return $pdo;
}
