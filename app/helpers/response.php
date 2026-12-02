<?php

// RESPUESTAS JSON
function sendJson(int $status, array $data): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function sendServerError(Throwable $error): void
{
    error_log($error->getMessage());
    sendJson(500, ['error' => 'Ocurrió un problema en el servidor. Inténtalo de nuevo más tarde.']);
}

function sendNotFound(): void
{
    sendJson(404, ['error' => 'La acción solicitada no existe.']);
}

// LECTURA DE DATOS
function readJsonBody(): array
{
    $data = json_decode(file_get_contents('php://input'), true);

    if (!is_array($data)) {
        return [];
    }

    return $data;
}

function cleanText($value): string
{
    if (!is_string($value)) {
        return '';
    }

    return trim($value);
}
