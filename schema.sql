-- TaskVault database (MySQL 8+)
DROP DATABASE IF EXISTS taskvault;
CREATE DATABASE taskvault CHARACTER SET utf8mb4;
USE taskvault;

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash CHAR(64) NOT NULL,
  role ENUM('admin','employee') NOT NULL DEFAULT 'employee',
  position VARCHAR(80),
  phone VARCHAR(20),
  department_id INT NULL,
  joined_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

CREATE TABLE tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  assigned_to INT NULL,
  created_by INT NOT NULL,
  priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  status ENUM('todo','in_progress','done') NOT NULL DEFAULT 'todo',
  due_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assigned_to) REFERENCES employees(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES employees(id)
);

CREATE VIEW task_overview AS
SELECT t.id, t.title, t.priority, t.status, t.due_date,
       e.name AS assignee, d.name AS department
FROM tasks t
LEFT JOIN employees e ON e.id = t.assigned_to
LEFT JOIN departments d ON d.id = e.department_id;

INSERT INTO departments (name) VALUES ('Engineering'),('Design'),('HR'),('Marketing');

-- passwords: admin123 / pass123 (SHA-256 hashed)
INSERT INTO employees (name,email,password_hash,role,position,phone,department_id) VALUES
('Admin User','admin@taskvault.com',SHA2('admin123',256),'admin','Manager','01700000000',3),
('Rahim Uddin','rahim@taskvault.com',SHA2('pass123',256),'employee','Backend Developer','01711111111',1),
('Nusrat Jahan','nusrat@taskvault.com',SHA2('pass123',256),'employee','UI Designer','01722222222',2),
('Karim Hasan','karim@taskvault.com',SHA2('pass123',256),'employee','Marketing Executive','01733333333',4);

INSERT INTO tasks (title,description,assigned_to,created_by,priority,status,due_date) VALUES
('Build login API','JWT-less token login with Express',2,1,'high','in_progress',DATE_ADD(CURDATE(),INTERVAL 3 DAY)),
('Design dashboard mockup','Figma mockup for the dashboard',3,1,'medium','todo',DATE_ADD(CURDATE(),INTERVAL 5 DAY)),
('Social media campaign','Plan December campaign',4,1,'low','done',DATE_SUB(CURDATE(),INTERVAL 2 DAY)),
('Fix database indexes','Optimise slow queries',2,1,'high','todo',DATE_SUB(CURDATE(),INTERVAL 1 DAY));
