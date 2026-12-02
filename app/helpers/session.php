<?php

// SESION
function startSession(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start([
            'cookie_httponly' => true,
            'cookie_samesite' => 'Lax',
        ]);
    }
}

function loginUser(int $id, string $role, string $fullName): void
{
    session_regenerate_id(true);

    $_SESSION['user_id'] = $id;
    $_SESSION['user_role'] = $role;
    $_SESSION['user_name'] = $fullName;
}

function logoutUser(): void
{
    $_SESSION = [];
    session_destroy();
}

function currentUser(): ?array
{
    if (!isset($_SESSION['user_id'])) {
        return null;
    }

    return [
        'id' => $_SESSION['user_id'],
        'role' => $_SESSION['user_role'],
        'fullName' => $_SESSION['user_name'],
    ];
}

// ROLES
function requireRole(array $roles): array
{
    $user = currentUser();

    if ($user === null) {
        sendJson(401, ['error' => 'Debes iniciar sesión para continuar.']);
    }

    if (!in_array($user['role'], $roles, true)) {
        sendJson(403, ['error' => 'No tienes permiso para realizar esta acción.']);
    }

    return $user;
}
