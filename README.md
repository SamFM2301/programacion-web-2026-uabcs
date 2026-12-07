# Mente

Sitio web para encontrar psicólogos en Baja California Sur y agendar citas en línea o presenciales.
Proyecto final de Programación Web y Base de Datos (UABCS, 2026).

- **Frontend:** HTML, CSS y JavaScript (módulos ES), sin frameworks. SweetAlert2 para confirmaciones.
- **Backend:** PHP 8 con PDO, patrón MVC con funciones.
- **Base de datos:** MariaDB / MySQL (XAMPP).

## Integrantes del equipo

- Jose Isaac Camacho Vazquez
- Esteban Samuel Frias Martinez

## Estructura

```
.env.example             plantilla de configuración (sí va a Git)
.env                     configuración real (NO va a Git)
app/                     backend, fuera de la raíz web
  bootstrap.php          carga todo y abre la sesión
  config/                lectura del .env, conexión PDO y horario de atención
  helpers/               respuestas JSON y sesión / roles
  models/                consultas a la BD (vistas, procedimiento, transacción)
  controllers/           validaciones y lógica de cada módulo
database/                scripts SQL (se corren en orden)
  01_schema.sql          base de datos y tablas
  02_seed.sql            datos iniciales
  03_programming.sql     vistas, procedimiento almacenado y trigger
  04_users.sql           usuario limitado app_user
public/                  raíz del servidor web
  api/                   endpoints: auth, psychologists, appointments, admin
  pages/ scripts/ styles/ assets/
  vendor/sweetalert2/    copia del build ESM de SweetAlert2
```

## Instalación con XAMPP

> En este equipo el MySQL de XAMPP usa el puerto **3307**, porque el 3306 lo ocupa el servicio MySQL80.
> Se cambió `port=3307` en `C:\xampp\mysql\bin\my.ini` y en `C:\xampp\phpMyAdmin\config.inc.php`.
> Si tu MySQL usa el 3306, cambia el puerto en los comandos y en el `.env`.

### 1. Crear el archivo .env

Desde la carpeta del proyecto, copia la plantilla:

```
copy .env.example .env
```

| Variable | Para qué sirve |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Servidor, puerto y nombre de la base (`mente`). |
| `DB_USER`, `DB_PASSWORD` | Usuario limitado `app_user`. La contraseña debe ser la misma que la de `04_users.sql`. |
| `AES_KEY` | Llave para cifrar teléfonos y notas. Debe ser la misma que se usa en `@aes_key` al correr `02_seed.sql`. |

### 2. Crear la base de datos

Inicia **MySQL** desde el panel de XAMPP y corre los scripts **en este orden**, desde la carpeta del proyecto, con el usuario `root`.
El `02_seed.sql` necesita la llave AES en la variable `@aes_key`; usa el mismo valor de `AES_KEY` de tu `.env`:

```
C:\xampp\mysql\bin\mysql.exe -u root -P 3307 --default-character-set=utf8mb4 -e "SOURCE database/01_schema.sql;"
C:\xampp\mysql\bin\mysql.exe -u root -P 3307 --default-character-set=utf8mb4 -e "SET @aes_key='mente_llave_ejemplo_2026'; SOURCE database/02_seed.sql;"
C:\xampp\mysql\bin\mysql.exe -u root -P 3307 --default-character-set=utf8mb4 -e "SOURCE database/03_programming.sql;"
C:\xampp\mysql\bin\mysql.exe -u root -P 3307 --default-character-set=utf8mb4 -e "SOURCE database/04_users.sql;"
```

- Los scripts se pueden volver a correr desde cero: `01_schema.sql` borra y crea la base otra vez.
- `04_users.sql` crea `app_user` con la contraseña de ejemplo `mente_app_2026`, la misma de `.env.example`. Si la cambias, cámbiala también en tu `.env`.
- Las citas de prueba usan fechas relativas al día en que se corre el seed (semana pasada y semana siguiente).

### 3. Levantar el sitio

Con el servidor de PHP, desde la carpeta del proyecto:

```
C:\xampp\php\php.exe -S localhost:8000 -t public
```

Abre http://localhost:8000/

Con Apache también funciona: crea un enlace en `htdocs` que apunte a `public/` (en cmd, una sola vez) y abre http://localhost/mente/

```
mklink /J C:\xampp\htdocs\mente "<ruta del proyecto>\public"
```

## Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@mente.mx | Admin2026! |
| Psicólogo | samuel.frias@mente.mx (y los demás `@mente.mx`) | Psicologo2026! |
| Paciente | ana.lopez@correo.com | Paciente2026! |
| Paciente | carlos.mendoza@correo.com | Paciente2026! |
| Paciente | sofia.castro@correo.com | Paciente2026! |

Psicólogos: samuel.frias, mariana.cota, andres.geraldo, lucia.amador, fernando.lucero, valeria.meza, ricardo.osuna y paola.villavicencio, todos `@mente.mx`.

## Agregar un psicólogo nuevo

Los psicólogos no se registran desde la web; se insertan directamente en la base de datos.

1. Genera el hash de su contraseña:
   ```
   C:\xampp\php\php.exe -r "echo password_hash('Psicologo2026!', PASSWORD_DEFAULT);"
   ```
2. Guarda este SQL en un archivo (por ejemplo `nuevo.sql`) y pega el hash donde dice `HASH_GENERADO`.
   Los ids de especialidad y ciudad están en las tablas `specialties` y `cities`.
   ```sql
   USE mente;

   INSERT INTO users (role, full_name, email, phone, password_hash)
   VALUES ('psychologist', 'Psic. Nombre Apellido', 'nombre.apellido@mente.mx',
     AES_ENCRYPT('6121234567', @aes_key), 'HASH_GENERADO');

   INSERT INTO psychologists (user_id, specialty_id, city_id, description, session_price,
     offers_online, offers_in_person, office_address)
   VALUES (LAST_INSERT_ID(), 1, 1, 'Descripción del especialista.', 600, 1, 1,
     'Calle Ejemplo 123, Col. Centro, La Paz');
   ```
3. Córrelo con la misma llave AES del `.env`:
   ```
   C:\xampp\mysql\bin\mysql.exe -u root -P 3307 --default-character-set=utf8mb4 -e "SET @aes_key='mente_llave_ejemplo_2026'; SOURCE nuevo.sql;"
   ```

Aparece en el buscador al instante y puede iniciar sesión con su correo.

## Demostrar que app_user no puede ejecutar DDL

La aplicación se conecta con `app_user`, que solo tiene `SELECT`, `INSERT`, `UPDATE`, `DELETE` y `EXECUTE`:

```
C:\xampp\mysql\bin\mysql.exe -u app_user -pmente_app_2026 -h 127.0.0.1 -P 3307 mente -e "SHOW GRANTS;"
C:\xampp\mysql\bin\mysql.exe -u app_user -pmente_app_2026 -h 127.0.0.1 -P 3307 mente -e "CREATE TABLE prueba (id INT);"
C:\xampp\mysql\bin\mysql.exe -u app_user -pmente_app_2026 -h 127.0.0.1 -P 3307 mente -e "DROP TABLE appointments;"
```

Los dos últimos responden `ERROR 1142 (42000): CREATE command denied` y `DROP command denied`.

## Objetos de la base de datos y dónde se usan

| Objeto | Qué hace | Dónde se ve en la página |
|---|---|---|
| Vista `vw_psychologist_catalog` | Une psicólogo, usuario, especialidad y ciudad, y cuenta sus sesiones atendidas (`COUNT`). Solo muestra psicólogos activos. | Buscador, perfil y recomendados. |
| Vista `vw_appointment_details` | Datos legibles de cada cita y el estado "Completada" calculado con la fecha y hora. | Mis citas, panel del psicólogo y panel de administración. |
| Procedimiento `sp_book_appointment` | Parámetros `IN` y `OUT`. Dentro de una transacción revisa si el horario está ocupado (`SLOT_TAKEN` y `ROLLBACK`) o crea la sala, inserta la cita y hace `COMMIT`. | Paso "Confirmar cita" del flujo de agendar. |
| Trigger `trg_appointments_after_update` | Cuando una cita pasa de agendada a cancelada, la registra en `appointment_logs`. | Bitácora de cancelaciones del panel de administración. |
| Transacción con PDO | Al desactivar un psicólogo cancela sus citas futuras y desactiva su usuario; si algo falla hace `rollBack`. | Botón "Desactivar" del panel de administración. |

Datos cifrados con `AES_ENCRYPT`: el teléfono de los usuarios y el texto opcional de la cita. Las contraseñas usan `password_hash` (bcrypt) en una columna `VARCHAR(255)`, de 8 a 72 caracteres.

## API

Todas las respuestas son JSON con mensajes en español. Cada endpoint revisa la sesión y el rol que necesita.

| Archivo | Acciones |
|---|---|
| `api/auth.php` | `register`, `login`, `logout`, `me` |
| `api/psychologists.php` | lista con filtros, perfil (`id`), `filters`, `recommended` |
| `api/appointments.php` | `availability`, `booking-data`, `book`, `mine`, `cancel`, `agenda`, `cancel-external` |
| `api/admin.php` | `summary`, `psychologists`, `appointments`, `logs`, `update`, `deactivate` |

Códigos usados: 200, 201, 400, 401, 403, 404, 409, 422 y 500. Si la base de datos falla, el detalle queda en el log del servidor y el usuario ve un mensaje genérico.
