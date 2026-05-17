-- ╔══════════════════════════════════════════════╗
-- ║  SalonGest Salon Manager — Setup SQL           ║
-- ║  Ejecutar UNA sola vez para crear la BD      ║
-- ╚══════════════════════════════════════════════╝

SET NAMES utf8mb4;
SET time_zone = '-05:00'; -- Colombia (UTC-5)

-- ── USUARIOS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          VARCHAR(36)  PRIMARY KEY,
  username    VARCHAR(80)  NOT NULL UNIQUE,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('admin','staff') DEFAULT 'admin',
  active      TINYINT(1)   DEFAULT 1,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── EMPLEADOS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS employees (
  id          VARCHAR(36)  PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  role        VARCHAR(80),
  color       VARCHAR(20)  DEFAULT '#f43f5e',
  phone       VARCHAR(30),
  active      TINYINT(1)   DEFAULT 1,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── SERVICIOS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id                VARCHAR(36)    PRIMARY KEY,
  name              VARCHAR(120)   NOT NULL,
  category          VARCHAR(60),
  duration          INT            DEFAULT 60,
  price             DECIMAL(12,2)  DEFAULT 0,
  employee_percent  INT            DEFAULT 40,
  active            TINYINT(1)     DEFAULT 1,
  created_at        TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── CITAS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id            VARCHAR(36)   PRIMARY KEY,
  client_name   VARCHAR(120)  NOT NULL,
  client_phone  VARCHAR(30),
  employee_id   VARCHAR(36),
  service_id    VARCHAR(36),
  date          DATE          NOT NULL,
  start_time    TIME          NOT NULL,
  end_time      TIME,
  status        ENUM('pending','confirmed','completed','cancelled') DEFAULT 'pending',
  notes         TEXT,
  price         DECIMAL(12,2) DEFAULT 0,
  paid          TINYINT(1)    DEFAULT 0,
  source        ENUM('admin','online') DEFAULT 'admin',
  created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL,
  FOREIGN KEY (service_id)  REFERENCES services(id)  ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── MOVIMIENTOS DE CAJA ──────────────────────────
CREATE TABLE IF NOT EXISTS cash_movements (
  id           VARCHAR(36)   PRIMARY KEY,
  type         ENUM('income','expense') NOT NULL,
  amount       DECIMAL(12,2) NOT NULL,
  description  VARCHAR(255),
  category     VARCHAR(80),
  employee_id  VARCHAR(36),
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── GASTOS ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id           VARCHAR(36)   PRIMARY KEY,
  description  VARCHAR(255)  NOT NULL,
  category     VARCHAR(80),
  amount       DECIMAL(12,2) NOT NULL,
  employee_id  VARCHAR(36),
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── HORARIOS ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS schedules (
  id           VARCHAR(36)  PRIMARY KEY,
  employee_id  VARCHAR(36)  NOT NULL,
  day          ENUM('Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'),
  start_time   TIME,
  end_time     TIME,
  active       TINYINT(1)   DEFAULT 1,
  UNIQUE KEY uq_emp_day (employee_id, day),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ═══════════════════════════════════════════════
-- DATOS INICIALES
-- ═══════════════════════════════════════════════

-- Usuario administrador por defecto
-- Password: Admin2024! (cámbiala después de entrar)
INSERT IGNORE INTO users (id, username, email, password, role) VALUES
('user-admin-001', 'admin', 'admin@salon.com',
 '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGJ9RKfWQEDrOgW0tUUvxHy3gXq', 'admin');

-- Empleados de ejemplo
INSERT IGNORE INTO employees (id, name, role, color, phone) VALUES
('emp-001', 'María García',   'Estilista Senior', '#f43f5e', '300-111-2222'),
('emp-002', 'Laura Martínez', 'Colorista',        '#8b5cf6', '300-333-4444'),
('emp-003', 'Ana López',      'Manicurista',      '#0891b2', '300-555-6666');

-- Servicios de ejemplo
INSERT IGNORE INTO services (id, name, category, duration, price, employee_percent) VALUES
('svc-001', 'Corte de Cabello',   'Cabello', 45,  35000,  40),
('svc-002', 'Tinte Completo',     'Color',   120, 120000, 45),
('svc-003', 'Mechas / Balayage',  'Color',   150, 180000, 45),
('svc-004', 'Manicure',           'Uñas',    60,  25000,  50),
('svc-005', 'Pedicure',           'Uñas',    75,  35000,  50),
('svc-006', 'Tratamiento Capilar','Cabello',  60,  55000,  40),
('svc-007', 'Alisado Keratina',   'Cabello', 180, 250000, 45),
('svc-008', 'Peinado y Styling',  'Cabello',  45,  40000,  40);

-- Horarios de ejemplo (Lun–Sáb)
INSERT IGNORE INTO schedules (id, employee_id, day, start_time, end_time) VALUES
('sch-001', 'emp-001', 'Lunes',     '08:00', '18:00'),
('sch-002', 'emp-001', 'Martes',    '08:00', '18:00'),
('sch-003', 'emp-001', 'Miércoles', '08:00', '18:00'),
('sch-004', 'emp-001', 'Jueves',    '08:00', '18:00'),
('sch-005', 'emp-001', 'Viernes',   '08:00', '18:00'),
('sch-006', 'emp-001', 'Sábado',    '08:00', '14:00'),
('sch-007', 'emp-002', 'Lunes',     '08:00', '18:00'),
('sch-008', 'emp-002', 'Martes',    '08:00', '18:00'),
('sch-009', 'emp-002', 'Miércoles', '08:00', '18:00'),
('sch-010', 'emp-002', 'Jueves',    '08:00', '18:00'),
('sch-011', 'emp-002', 'Viernes',   '08:00', '18:00'),
('sch-012', 'emp-002', 'Sábado',    '08:00', '14:00'),
('sch-013', 'emp-003', 'Lunes',     '08:00', '18:00'),
('sch-014', 'emp-003', 'Martes',    '08:00', '18:00'),
('sch-015', 'emp-003', 'Miércoles', '08:00', '18:00'),
('sch-016', 'emp-003', 'Jueves',    '08:00', '18:00'),
('sch-017', 'emp-003', 'Viernes',   '08:00', '18:00'),
('sch-018', 'emp-003', 'Sábado',    '08:00', '14:00');

-- ── INVENTARIO ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory (
  id          VARCHAR(36)   PRIMARY KEY,
  name        VARCHAR(255)  NOT NULL,
  sku         VARCHAR(80),
  category    VARCHAR(80),
  quantity    INT           DEFAULT 0,
  unit_cost   DECIMAL(12,2) DEFAULT 0,
  price       DECIMAL(12,2) DEFAULT 0,
  active      TINYINT(1)    DEFAULT 1,
  created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Ejemplo de inventario
INSERT IGNORE INTO inventory (id, name, sku, category, quantity, unit_cost, price) VALUES
('inv-001', 'Shampoo Profesional', 'SH-001', 'Productos', 10, 15000, 22000),
('inv-002', 'Acondicionador', 'AC-001', 'Productos', 8, 12000, 18000);
