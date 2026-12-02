-- BASE DE DATOS
DROP DATABASE IF EXISTS mente;
CREATE DATABASE mente CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mente;

-- CATALOGOS
CREATE TABLE specialties (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL
);

CREATE TABLE cities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL
);

-- USUARIOS
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role ENUM('admin', 'patient', 'psychologist') NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARBINARY(32) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- PSICOLOGOS
CREATE TABLE psychologists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  specialty_id INT NOT NULL,
  city_id INT NOT NULL,
  description TEXT NOT NULL,
  session_price DECIMAL(8, 2) NOT NULL,
  offers_online TINYINT(1) NOT NULL DEFAULT 0,
  offers_in_person TINYINT(1) NOT NULL DEFAULT 0,
  office_address VARCHAR(255) NOT NULL,
  
  FOREIGN KEY (user_id) REFERENCES users (id),
  FOREIGN KEY (specialty_id) REFERENCES specialties (id),
  FOREIGN KEY (city_id) REFERENCES cities (id)
);

-- SALAS VIRTUALES
CREATE TABLE online_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  psychologist_id INT NOT NULL,
  room_code VARCHAR(12) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (patient_id, psychologist_id),
  FOREIGN KEY (patient_id) REFERENCES users (id),
  FOREIGN KEY (psychologist_id) REFERENCES psychologists (id)
);

-- CITAS
CREATE TABLE appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  psychologist_id INT NOT NULL,
  patient_id INT NULL,
  external_patient_name VARCHAR(100) NULL,
  modality ENUM('online', 'in_person') NOT NULL,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  session_price DECIMAL(8, 2) NOT NULL,
  patient_notes VARBINARY(2048) NULL,
  room_id INT NULL,
  status ENUM('scheduled', 'cancelled') NOT NULL DEFAULT 'scheduled',
  cancellation_reason VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (psychologist_id) REFERENCES psychologists (id),
  FOREIGN KEY (patient_id) REFERENCES users (id),
  FOREIGN KEY (room_id) REFERENCES online_rooms (id)
);

-- BITACORA
CREATE TABLE appointment_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT NOT NULL,
  action ENUM('cancelled') NOT NULL,
  old_status VARCHAR(20) NOT NULL,
  new_status VARCHAR(20) NOT NULL,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (appointment_id) REFERENCES appointments (id)
);
