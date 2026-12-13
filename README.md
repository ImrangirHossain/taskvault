# TaskVault - Employee & Task Management System

## 1. Setup (step by step)
1. Install **Node.js** (nodejs.org) and **MySQL 8** (+ MySQL Workbench).
2. Workbench e `schema.sql` open kore run koro (database + tables + sample data toiri hobe).
3. `server.js` er top e `password: ''` er jaygay tomar MySQL root password dao.
4. Terminal e project folder e giye:
   ```
   npm install
   npm start
   ```
5. Browser e kholo: http://localhost:3000

Login: `admin@taskvault.com / admin123` (Admin), `rahim@taskvault.com / pass123` (Employee)

## 2. Folder structure
```
TaskVault/
 schema.sql      -> MySQL database
 server.js       -> Backend (Express REST API + MySQL connection)
 package.json
 public/index.html -> Frontend (HTML+CSS+JS)
```

## 3. Database (ER)
departments 1 --- * employees 1 --- * tasks (assigned_to)
employees 1 --- * tasks (created_by)
- ON DELETE SET NULL: department/employee delete holeo task/employee data thake.
- View `task_overview` : task + assignee + department ekshathe.

## 4. Features
- Login (Admin / Employee role), password SHA-256 hashed
- Admin: employee, department, task er full CRUD
- Employee: shudhu nijer task dekhe + status update kore
- Dashboard: total / in-progress / done / overdue count
- Overdue task laal e highlight

## 5. API
| Method | URL | Kaj |
|---|---|---|
| POST | /api/login | login |
| GET | /api/stats | dashboard count |
| GET/POST/PUT/DELETE | /api/employees | employee CRUD |
| GET/POST/PUT/DELETE | /api/departments | department CRUD |
| GET/POST/PUT/DELETE | /api/tasks | task CRUD |
| PATCH | /api/tasks/:id/status | status change |

## 6. Presentation outline (8 slide)
1. Title: TaskVault + tomar nam
2. Problem: Excel/khata te task track kora kothin, deadline miss hoy
3. Solution: ekta web system jekhane employee o task manage hoy
4. Features (upore list)
5. Technology: HTML/CSS/JS, Node.js + Express, MySQL
6. Database design: 3 table + ER diagram
7. Live demo: Admin login -> task toiri -> Employee login -> status change -> Dashboard
8. Future work & Conclusion: email notification, file upload, report export

## 7. Possible teacher questions
- **Keno MySQL?** Relational data, foreign key diye relation, free o popular.
- **Password kivabe secure?** SHA-256 hash kore store hoy, plain text na.
- **SQL injection thekbe kivabe?** `?` placeholder (prepared statement) use kora hoyeche.
- **Role-based access?** Backend middleware `adminOnly` diye check hoy.
- **Employee delete korle task er ki hobe?** `ON DELETE SET NULL`, task unassigned hoye thake.
- **Improve korte hole?** JWT + bcrypt, pagination, email notification.
