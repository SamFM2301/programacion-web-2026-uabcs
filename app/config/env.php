<?php

// LECTURA DEL ARCHIVO .ENV
function loadEnv(): array
{
    static $values = null;

    if ($values !== null) {
        return $values;
    }

    $path = __DIR__ . '/../../.env';

    if (!is_file($path)) {
        throw new RuntimeException('No existe el archivo .env en la carpeta del proyecto.');
    }

    $values = [];
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

    foreach ($lines as $line) {
        $line = trim($line);

        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }

        $parts = explode('=', $line, 2);

        if (count($parts) === 2) {
            $values[trim($parts[0])] = trim($parts[1]);
        }
    }

    return $values;
}

function env(string $key): string
{
    $values = loadEnv();

    if (!isset($values[$key])) {
        throw new RuntimeException("Falta la variable $key en el archivo .env.");
    }

    return $values[$key];
}
