USE mente;

-- CATALOGOS
INSERT INTO specialties (id, name) VALUES
  (1, 'Ansiedad y estrés'),
  (2, 'Depresión'),
  (3, 'Terapia de pareja'),
  (4, 'Infantil y adolescente'),
  (5, 'Duelo'),
  (6, 'Autoestima'),
  (7, 'Adicciones');

INSERT INTO cities (id, name) VALUES
  (1, 'La Paz'),
  (2, 'San José del Cabo'),
  (3, 'Cabo San Lucas'),
  (4, 'Ciudad Constitución'),
  (5, 'Loreto'),
  (6, 'Todos Santos'),
  (7, 'Guerrero Negro');

-- USUARIOS
INSERT INTO users (id, role, full_name, email, phone, password_hash) VALUES
  (1, 'admin', 'Administración Mente', 'admin@mente.mx', AES_ENCRYPT('6120000000', @aes_key), '$2y$12$socOWI9Ezplu5nSFgIR6uOYBnO5zyhPD.vUInsd8Fygy9LPNUJt8u'),
  (2, 'psychologist', 'Dr. Samuel Frías', 'samuel.frias@mente.mx', AES_ENCRYPT('6121102030', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (3, 'psychologist', 'Dra. Mariana Cota', 'mariana.cota@mente.mx', AES_ENCRYPT('6121203040', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (4, 'psychologist', 'Psic. Andrés Geraldo', 'andres.geraldo@mente.mx', AES_ENCRYPT('6241304050', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (5, 'psychologist', 'Dra. Lucía Amador', 'lucia.amador@mente.mx', AES_ENCRYPT('6241405060', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (6, 'psychologist', 'Psic. Fernando Lucero', 'fernando.lucero@mente.mx', AES_ENCRYPT('6131506070', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (7, 'psychologist', 'Dra. Valeria Meza', 'valeria.meza@mente.mx', AES_ENCRYPT('6131607080', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (8, 'psychologist', 'Psic. Ricardo Osuna', 'ricardo.osuna@mente.mx', AES_ENCRYPT('6121708090', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (9, 'psychologist', 'Dra. Paola Villavicencio', 'paola.villavicencio@mente.mx', AES_ENCRYPT('6121809010', @aes_key), '$2y$12$x8WMRJEhk/gjbcKqqdKyKemZ/Y9WdoFdD0/AIrbQ2ftbUxjqnds.m'),
  (10, 'patient', 'Ana López Ruiz', 'ana.lopez@correo.com', AES_ENCRYPT('6125551234', @aes_key), '$2y$12$sKD3bgfxRGNek3HR1ReZ3e1AYhJQ1KguykzlGFbNbVjRGnyhAK0ni'),
  (11, 'patient', 'Carlos Mendoza Verdugo', 'carlos.mendoza@correo.com', AES_ENCRYPT('6245552345', @aes_key), '$2y$12$sKD3bgfxRGNek3HR1ReZ3e1AYhJQ1KguykzlGFbNbVjRGnyhAK0ni'),
  (12, 'patient', 'Sofía Castro Higuera', 'sofia.castro@correo.com', AES_ENCRYPT('6135553456', @aes_key), '$2y$12$sKD3bgfxRGNek3HR1ReZ3e1AYhJQ1KguykzlGFbNbVjRGnyhAK0ni');

-- PSICOLOGOS
INSERT INTO psychologists (id, user_id, specialty_id, city_id, description, session_price, offers_online, offers_in_person, office_address) VALUES
  (1, 2, 1, 1, 'Acompaño a personas con ansiedad, estrés laboral y ataques de pánico con terapia cognitivo-conductual y técnicas de respiración y manejo emocional.', 650.00, 1, 0, 'Calle Madero 1520, Col. Centro, La Paz'),
  (2, 3, 3, 1, 'Trabajo con parejas que buscan mejorar su comunicación, resolver conflictos y reconstruir la confianza, con un enfoque sistémico y respetuoso.', 700.00, 1, 1, 'Blvd. Forjadores 2350, Col. Las Garzas, La Paz'),
  (3, 4, 2, 2, 'Atiendo procesos de depresión y tristeza persistente en adultos, ayudando a recuperar la motivación y a construir rutinas que den sentido al día a día.', 500.00, 0, 1, 'Calle Doblado 210, Col. Centro, San José del Cabo'),
  (4, 5, 4, 3, 'Especialista en niñas, niños y adolescentes: manejo de emociones, problemas escolares y orientación a madres y padres mediante terapia de juego.', 800.00, 1, 1, 'Av. Leona Vicario 455, Col. Lomas del Sol, Cabo San Lucas'),
  (5, 6, 5, 4, 'Acompañamiento en procesos de duelo por pérdida de seres queridos, separaciones o cambios importantes de vida, a tu ritmo y sin juicios.', 450.00, 1, 0, 'Calle Olachea 88, Col. Centro, Ciudad Constitución'),
  (6, 7, 6, 5, 'Te ayudo a fortalecer tu autoestima, poner límites sanos y desarrollar seguridad personal con herramientas prácticas para tu vida diaria.', 600.00, 1, 1, 'Calle Salvatierra 34, Col. Centro, Loreto'),
  (7, 8, 1, 1, 'Psicólogo clínico enfocado en estrés, insomnio y preocupación constante, con sesiones estructuradas y ejercicios entre sesiones.', 550.00, 0, 1, 'Av. Isabel la Católica 1105, Col. Esterito, La Paz'),
  (8, 9, 7, 6, 'Tratamiento de adicciones y consumo problemático de alcohol o sustancias, con prevención de recaídas y apoyo a la familia.', 750.00, 1, 1, 'Calle Juárez 12, Col. Centro, Todos Santos');

-- SALAS VIRTUALES
INSERT INTO online_rooms (id, patient_id, psychologist_id, room_code) VALUES
  (1, 10, 1, 'qbr-xkta-mfz'),
  (2, 11, 6, 'hvn-pwos-tle'),
  (3, 12, 2, 'dmc-jyre-wqa'),
  (4, 11, 1, 'zkp-lumn-bsy');

-- CITAS
SET @last_monday = CURDATE() - INTERVAL (WEEKDAY(CURDATE()) + 7) DAY;
SET @next_monday = CURDATE() + INTERVAL (7 - WEEKDAY(CURDATE())) DAY;

INSERT INTO appointments (id, psychologist_id, patient_id, external_patient_name, modality, appointment_date, start_time, session_price, patient_notes, room_id, status, cancellation_reason) VALUES
  (1, 1, 10, NULL, 'online', @last_monday, '10:00:00', 650.00, AES_ENCRYPT('Me cuesta dormir por la preocupación del trabajo.', @aes_key), 1, 'scheduled', NULL),
  (2, 2, 11, NULL, 'in_person', @last_monday + INTERVAL 2 DAY, '16:00:00', 700.00, NULL, NULL, 'scheduled', NULL),
  (3, 3, 12, NULL, 'in_person', @last_monday + INTERVAL 3 DAY, '11:00:00', 500.00, AES_ENCRYPT('Quiero entender por qué me siento sin energía.', @aes_key), NULL, 'scheduled', NULL),
  (4, 1, NULL, 'Laura Peña Soto', 'online', @last_monday + INTERVAL 1 DAY, '09:00:00', 650.00, NULL, NULL, 'scheduled', NULL),
  (5, 1, 10, NULL, 'online', @next_monday + INTERVAL 1 DAY, '10:00:00', 650.00, AES_ENCRYPT('Dar seguimiento a los ejercicios de respiración.', @aes_key), 1, 'scheduled', NULL),
  (6, 4, 10, NULL, 'in_person', @next_monday + INTERVAL 3 DAY, '13:00:00', 800.00, NULL, NULL, 'scheduled', NULL),
  (7, 6, 11, NULL, 'online', @next_monday + INTERVAL 2 DAY, '12:00:00', 600.00, AES_ENCRYPT('Trabajar en poner límites con mi familia.', @aes_key), 2, 'scheduled', NULL),
  (8, 1, NULL, 'Jorge Ramírez Ojeda', 'online', @next_monday + INTERVAL 2 DAY, '17:00:00', 650.00, NULL, NULL, 'scheduled', NULL),
  (9, 2, 12, NULL, 'online', @next_monday + INTERVAL 4 DAY, '09:00:00', 700.00, NULL, 3, 'scheduled', NULL),
  (10, 1, 11, NULL, 'online', @next_monday + INTERVAL 1 DAY, '11:00:00', 650.00, NULL, 4, 'cancelled', 'Tuve un imprevisto en el trabajo.'),
  (11, 7, 12, NULL, 'in_person', @last_monday + INTERVAL 4 DAY, '15:00:00', 550.00, NULL, NULL, 'cancelled', 'Me cambiaron el horario de clases.');
