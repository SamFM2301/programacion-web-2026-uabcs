-- USUARIO DE LA APLICACION
DROP USER IF EXISTS 'app_user'@'localhost';
CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'mente_app_2026';

-- PERMISOS
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON mente.* TO 'app_user'@'localhost';
