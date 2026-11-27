# Smart Campus Service Management System

A web platform where students request college services (marks cards,
bonafide certificates, transcripts, ID cards, etc.), track progress,
and receive notifications. Staff and admin process requests and
monitor workload.

## Tech stack
- Frontend: Next.js (React)
- Backend: Node.js, Express.js
- Database: MySQL
- Auth: JWT, bcrypt, role-based access (student / staff / admin)
- Uploads: Multer

## Features
- Student registration and login
- Submit service requests with student name, USN, details, and document uploads
- Department-wise routing of requests
- Approval workflow: approve, reject with a reason, and mark requests completed
- Status tracking with a full history timeline
- In-app notifications with unread badges
- Role-based dashboards with request charts and recent activity
- Profile, password, and notification preference settings
- Admin user management

## Database schema
- `backend/database/schema.sql` defines the current tables and columns, including request student-name/USN fields, user phone/notification preference fields, and the `user_preferences` table.
- `npm run init-db` creates missing tables from this schema. It does not alter existing tables or apply migrations.
- `backend/database/migrations.sql` adds the columns introduced after the original schema. Back up an existing database and run this migration once only if it was created from that original schema. Do not run it on a fresh database initialized from the current `schema.sql`, because those request columns already exist.

## Secure account setup
- `npm run init-db` does not create users, reset passwords, or overwrite existing account data.
- Configure `JWT_SECRET` and a private 64-character hexadecimal `ADMIN_SETUP_KEY` in `backend/.env` before first-time setup. Generate each value locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and do not commit or share the generated values.
- Start the backend and frontend, then open the login page. If no Admin exists, the initial Admin setup form will require the configured setup key. The endpoint permits only one Admin to be created and closes once that account exists.
- Students can register only student accounts. Admins create staff/officer accounts from User Management. Account passwords are individually chosen and stored as bcrypt hashes.
- Existing accounts and passwords are preserved. Existing users can change their password from Profile & Settings after signing in with their current password. If this database already has an Admin, first-time setup is intentionally unavailable.
- Use HTTPS in production and keep `.env` files private.

## Run locally
1. Create the database: `CREATE DATABASE smart_campus;`
2. Backend:
   ```powershell
   cd backend
   npm install
   copy .env.example .env
   # Edit .env with your MySQL connection values and secure JWT/setup keys.
   npm run init-db
   # For an existing database created from the original schema only:
   # Back it up, then execute database/migrations.sql once in your MySQL client.
   npm run dev
   ```
3. Frontend:
   ```powershell
   cd frontend
   npm install
   # Create .env.local with NEXT_PUBLIC_API_URL=http://localhost:5000/api
   npm run dev
   ```
4. Open http://localhost:3000.