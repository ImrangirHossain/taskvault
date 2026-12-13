-- TaskVault schema for CLOUD MySQL (TiDB / Aiven). Run in the database you already have selected.
DROP VIEW IF EXISTS task_overview;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;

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
SELECT t.id, t.title, t.priority, t.status, t.due_date, e.name AS assignee, d.name AS department
FROM tasks t LEFT JOIN employees e ON e.id = t.assigned_to LEFT JOIN departments d ON d.id = e.department_id;

INSERT INTO departments (name) VALUES ('Engineering'),('Design'),('HR'),('Marketing');
INSERT INTO employees (name,email,password_hash,role,position,phone,department_id) VALUES
('Admin User','admin@taskvault.com',SHA2('admin123',256),'admin','Manager','01700000000',(SELECT id FROM departments WHERE name='HR')),
('Rahim Uddin','rahim@taskvault.com',SHA2('pass123',256),'employee','Backend Developer','01711111111',(SELECT id FROM departments WHERE name='Engineering')),
('Nusrat Jahan','nusrat@taskvault.com',SHA2('pass123',256),'employee','UI Designer','01722222222',(SELECT id FROM departments WHERE name='Design')),
('Karim Hasan','karim@taskvault.com',SHA2('pass123',256),'employee','Marketing Executive','01733333333',(SELECT id FROM departments WHERE name='Marketing'));
INSERT INTO tasks (title,description,assigned_to,created_by,priority,status,due_date) VALUES
('Build login API','Token based login with Express',(SELECT id FROM employees WHERE email='rahim@taskvault.com'),(SELECT id FROM employees WHERE email='admin@taskvault.com'),'high','in_progress',DATE_ADD(CURDATE(),INTERVAL 3 DAY)),
('Design dashboard mockup','Figma mockup for the dashboard',(SELECT id FROM employees WHERE email='nusrat@taskvault.com'),(SELECT id FROM employees WHERE email='admin@taskvault.com'),'medium','todo',DATE_ADD(CURDATE(),INTERVAL 5 DAY)),
('Social media campaign','Plan December campaign',(SELECT id FROM employees WHERE email='karim@taskvault.com'),(SELECT id FROM employees WHERE email='admin@taskvault.com'),'low','done',DATE_SUB(CURDATE(),INTERVAL 2 DAY)),
('Fix database indexes','Optimise slow queries',(SELECT id FROM employees WHERE email='rahim@taskvault.com'),(SELECT id FROM employees WHERE email='admin@taskvault.com'),'high','todo',DATE_SUB(CURDATE(),INTERVAL 1 DAY));
