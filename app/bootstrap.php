<?php

// CONFIGURACION GENERAL
date_default_timezone_set('America/Mazatlan');
ini_set('display_errors', '0');

require __DIR__ . '/config/env.php';
require __DIR__ . '/config/database.php';
require __DIR__ . '/config/schedule.php';
require __DIR__ . '/helpers/response.php';
require __DIR__ . '/helpers/session.php';
require __DIR__ . '/models/user-model.php';
require __DIR__ . '/models/psychologist-model.php';
require __DIR__ . '/models/appointment-model.php';
require __DIR__ . '/models/admin-model.php';
require __DIR__ . '/controllers/auth-controller.php';
require __DIR__ . '/controllers/psychologist-controller.php';
require __DIR__ . '/controllers/appointment-controller.php';
require __DIR__ . '/controllers/admin-controller.php';

startSession();
