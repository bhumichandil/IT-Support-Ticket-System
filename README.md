# IT Support Ticket & SLA Management System

A Java Full Stack application for managing IT support tickets, role-based workflows, SLA monitoring, audit history, comments, and employee feedback.

## Technologies Used

- **Backend**: Java 21/23, Spring Boot 4, Spring Security, JWT (`jjwt`), Spring Data MongoDB, Bean Validation
- **Database**: MongoDB
- **Frontend**: React 19, Vite, React Router DOM, CSS3

## Features by Role

- **Employee**: Register/Login, create tickets (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), edit/delete own tickets, monitor SLA deadlines, post comments, view ticket audit history, and submit star ratings/feedback on resolved tickets.
- **Support Agent**: View assigned tickets, transition ticket status (`OPEN` → `IN_PROGRESS` → `RESOLVED`) with automatic SLA response/resolution tracking, post comments, monitor SLAs, and view received feedback.
- **Admin**: View system-wide ticket & priority statistics, view all tickets and assign/reassign them to agents, onboard new Support Agents, monitor all SLAs, and review all feedback reports.

## Running Locally

### 1. Start MongoDB
Ensure MongoDB is running on `localhost:27017`.

### 2. Start the Backend (Port 8080)
Set required environment variables first (do not commit secrets):
- `JWT_SECRET` (Base64-encoded 256-bit secret)
- Optional: `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (initial Admin account)
- Optional: `DEMO_ADMIN_PASSWORD`, `DEMO_AGENT_PASSWORD`, `DEMO_EMPLOYEE_PASSWORD` (for seeding demo users)

```powershell
cd backend\_it-support-system
.\mvnw.cmd spring-boot:run
```

### 3. Start the Frontend (Port 5173)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:8080`.
