<?php

// VALIDACIONES
function validateRegisterData(array $data): array
{
    $errors = [];

    if ($data['fullName'] === '') {
        $errors['fullName'] = 'Escribe tu nombre completo.';
    } elseif (mb_strlen($data['fullName']) < 3 || mb_strlen($data['fullName']) > 100) {
        $errors['fullName'] = 'El nombre debe tener entre 3 y 100 caracteres.';
    }

    if ($data['email'] === '') {
        $errors['email'] = 'Escribe tu correo electrónico.';
    } elseif (filter_var($data['email'], FILTER_VALIDATE_EMAIL) === false || mb_strlen($data['email']) > 150) {
        $errors['email'] = 'Escribe un correo válido, por ejemplo ejemplo@correo.com.';
    }

    if ($data['phone'] === '') {
        $errors['phone'] = 'Escribe tu teléfono.';
    } elseif (preg_match('/^\d{10}$/', $data['phone']) !== 1) {
        $errors['phone'] = 'El teléfono debe tener 10 dígitos, sin letras ni símbolos.';
    }

    if ($data['password'] === '') {
        $errors['password'] = 'Escribe una contraseña.';
    } elseif (strlen($data['password']) < 8 || strlen($data['password']) > 72) {
        $errors['password'] = 'La contraseña debe tener entre 8 y 72 caracteres.';
    } elseif (preg_match('/[A-Z]/', $data['password']) !== 1
        || preg_match('/[a-z]/', $data['password']) !== 1
        || preg_match('/\d/', $data['password']) !== 1) {
        $errors['password'] = 'La contraseña necesita al menos una mayúscula, una minúscula y un número.';
    }

    if ($data['passwordConfirm'] !== $data['password']) {
        $errors['passwordConfirm'] = 'Las contraseñas no coinciden.';
    }

    if ($data['acceptPrivacy'] !== true) {
        $errors['acceptPrivacy'] = 'Debes aceptar el tratamiento de tus datos para continuar.';
    }

    return $errors;
}

// REGISTRO
function registerPatient(): void
{
    $body = readJsonBody();

    $data = [
        'fullName' => cleanText($body['fullName'] ?? ''),
        'email' => mb_strtolower(cleanText($body['email'] ?? '')),
        'phone' => str_replace(' ', '', cleanText($body['phone'] ?? '')),
        'password' => $body['password'] ?? '',
        'passwordConfirm' => $body['passwordConfirm'] ?? '',
        'acceptPrivacy' => $body['acceptPrivacy'] ?? false,
    ];

    if (!is_string($data['password'])) {
        $data['password'] = '';
    }

    $errors = validateRegisterData($data);

    if (count($errors) > 0) {
        sendJson(422, ['error' => 'Revisa los campos marcados.', 'fields' => $errors]);
    }

    if (findUserByEmail($data['email']) !== null) {
        sendJson(409, [
            'error' => 'Ya existe una cuenta con ese correo.',
            'fields' => ['email' => 'Este correo ya está registrado. Inicia sesión o usa otro correo.'],
        ]);
    }

    $passwordHash = password_hash($data['password'], PASSWORD_DEFAULT);
    $userId = createPatient($data['fullName'], $data['email'], $data['phone'], $passwordHash);

    loginUser($userId, 'patient', $data['fullName']);

    sendJson(201, ['user' => currentUser()]);
}

// INICIO Y CIERRE DE SESION
function login(): void
{
    $body = readJsonBody();
    $email = mb_strtolower(cleanText($body['email'] ?? ''));
    $password = $body['password'] ?? '';
    $errors = [];

    if ($email === '') {
        $errors['email'] = 'Escribe tu correo electrónico.';
    }

    if (!is_string($password) || $password === '') {
        $errors['password'] = 'Escribe tu contraseña.';
    }

    if (count($errors) > 0) {
        sendJson(422, ['error' => 'Revisa los campos marcados.', 'fields' => $errors]);
    }

    $user = findUserByEmail($email);

    if ($user === null || !password_verify($password, $user['password_hash'])) {
        sendJson(401, ['error' => 'El correo o la contraseña no son correctos. Revísalos e inténtalo de nuevo.']);
    }

    if ((int) $user['is_active'] !== 1) {
        sendJson(403, ['error' => 'Tu cuenta no está activa. Comunícate con la administración de Mente.']);
    }

    loginUser((int) $user['id'], $user['role'], $user['full_name']);

    sendJson(200, ['user' => currentUser()]);
}

function logout(): void
{
    logoutUser();
    sendJson(200, ['message' => 'Cerraste sesión correctamente.']);
}

// USUARIO ACTUAL
function showCurrentUser(): void
{
    $user = currentUser();

    if ($user === null) {
        sendJson(200, ['user' => null]);
    }

    $savedUser = findUserById($user['id']);

    if ($savedUser === null || (int) $savedUser['is_active'] !== 1) {
        logoutUser();
        sendJson(200, ['user' => null]);
    }

    sendJson(200, ['user' => $user]);
}
