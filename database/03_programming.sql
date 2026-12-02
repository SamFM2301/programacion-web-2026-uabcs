USE mente;

-- VISTAS
CREATE OR REPLACE VIEW vw_psychologist_catalog AS
SELECT
  p.id AS psychologist_id,
  u.full_name,
  s.id AS specialty_id,
  s.name AS specialty_name,
  c.id AS city_id,
  c.name AS city_name,
  p.description,
  p.session_price,
  p.offers_online,
  p.offers_in_person,
  p.office_address,
  COUNT(a.id) AS completed_appointments

FROM psychologists p

JOIN users u ON u.id = p.user_id
JOIN specialties s ON s.id = p.specialty_id
JOIN cities c ON c.id = p.city_id

LEFT JOIN appointments a
  ON a.psychologist_id = p.id
  AND a.status = 'scheduled'
  AND TIMESTAMP(a.appointment_date, a.start_time) < NOW() - INTERVAL 1 HOUR
WHERE u.is_active = 1
GROUP BY p.id, u.full_name, s.id, s.name, c.id, c.name,
  p.description, p.session_price, p.offers_online, p.offers_in_person, p.office_address;

CREATE OR REPLACE VIEW vw_appointment_details AS
SELECT
  a.id AS appointment_id,
  a.psychologist_id,
  pu.full_name AS psychologist_name,
  s.name AS specialty_name,
  p.office_address,
  a.patient_id,
  COALESCE(patient.full_name, a.external_patient_name) AS patient_name,
  patient.phone AS patient_phone,
  a.patient_notes,
  a.modality,
  a.appointment_date,
  a.start_time,
  a.session_price,
  r.room_code,
  a.status,
  CASE
    WHEN a.status = 'cancelled' THEN 'cancelled'
    WHEN TIMESTAMP(a.appointment_date, a.start_time) < NOW() - INTERVAL 1 HOUR THEN 'completed'
    ELSE 'scheduled'
  END AS display_status,
  a.cancellation_reason
FROM appointments a
JOIN psychologists p ON p.id = a.psychologist_id
JOIN users pu ON pu.id = p.user_id
JOIN specialties s ON s.id = p.specialty_id
LEFT JOIN users patient ON patient.id = a.patient_id
LEFT JOIN online_rooms r ON r.id = a.room_id;

-- PROCEDIMIENTOS
DROP PROCEDURE IF EXISTS sp_book_appointment;

DELIMITER $$

CREATE PROCEDURE sp_book_appointment(
  IN p_psychologist_id INT,
  IN p_patient_id INT,
  IN p_external_name VARCHAR(100),
  IN p_modality VARCHAR(20),
  IN p_date DATE,
  IN p_start_time TIME,
  IN p_notes TEXT,
  IN p_room_code VARCHAR(12),
  IN p_aes_key VARCHAR(255),
  OUT p_appointment_id INT,
  OUT p_result VARCHAR(20)
)
BEGIN
  DECLARE v_taken INT DEFAULT 0;
  DECLARE v_price DECIMAL(8, 2);
  DECLARE v_room_id INT DEFAULT NULL;

  SET p_appointment_id = NULL;

  START TRANSACTION;

  SELECT COUNT(*) INTO v_taken
  FROM appointments
  WHERE psychologist_id = p_psychologist_id
    AND appointment_date = p_date
    AND start_time = p_start_time
    AND status = 'scheduled';

  IF v_taken > 0 THEN
    ROLLBACK;
    SET p_result = 'SLOT_TAKEN';
  ELSE
    SELECT session_price INTO v_price
    FROM psychologists
    WHERE id = p_psychologist_id;

    IF p_modality = 'online' AND p_patient_id IS NOT NULL THEN
      SELECT id INTO v_room_id
      FROM online_rooms
      WHERE patient_id = p_patient_id
        AND psychologist_id = p_psychologist_id;

      IF v_room_id IS NULL THEN
        INSERT INTO online_rooms (patient_id, psychologist_id, room_code)
        VALUES (p_patient_id, p_psychologist_id, p_room_code);

        SET v_room_id = LAST_INSERT_ID();
      END IF;
    END IF;

    INSERT INTO appointments (
      psychologist_id, patient_id, external_patient_name, modality,
      appointment_date, start_time, session_price, patient_notes, room_id
    ) VALUES (
      p_psychologist_id, p_patient_id, p_external_name, p_modality,
      p_date, p_start_time, v_price, AES_ENCRYPT(p_notes, p_aes_key), v_room_id
    );

    SET p_appointment_id = LAST_INSERT_ID();

    COMMIT;
    SET p_result = 'OK';
  END IF;
END$$

DELIMITER ;

-- TRIGGERS
DROP TRIGGER IF EXISTS trg_appointments_after_update;

DELIMITER $$

CREATE TRIGGER trg_appointments_after_update
AFTER UPDATE ON appointments
FOR EACH ROW
BEGIN
  IF OLD.status = 'scheduled' AND NEW.status = 'cancelled' THEN
    INSERT INTO appointment_logs (appointment_id, action, old_status, new_status, appointment_date, start_time)
    VALUES (NEW.id, 'cancelled', OLD.status, NEW.status, NEW.appointment_date, NEW.start_time);
  END IF;
END$$

DELIMITER ;
