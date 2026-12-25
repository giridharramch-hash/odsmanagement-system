# Vignan University — Student & ODS Management System (SQLite)

This is the updated version of the existing Vignan ODS project. It retains the original navy, gold and white branding, logo, campus photo, multi-step student application, certificate upload, tracking and administrator review interface. MongoDB Atlas and Cloudinary have been replaced with local SQLite. No cloud account, browser storage database or externally hosted certificate service is required.

This is a local student project, **not an official university service**. Use synthetic data until the university authorizes real records and a security review is complete.

## 1. Install and start in VS Code (Windows)

Install **Node.js 22.13 or newer (Node 24 LTS recommended)** from https://nodejs.org/. Open the extracted `ods-management-system` folder in VS Code. Open **Terminal → New Terminal** and run:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

On macOS/Linux use `cp .env.example .env` instead. SQLite uses Node's built-in `node:sqlite`; no separate SQLite installation is needed. The first run creates the local database automatically.

Open `backend/.env` and add these two lines, replacing the password with your own strong unique password:

```dotenv
ADMIN_USERNAME=admin
ADMIN_PASSWORD=YOUR_OWN_STRONG_PASSWORD
```

Use a password of **at least 12 characters**, at most 72 UTF-8 bytes. Do not leave a placeholder. Create the admin account once:

```powershell
npm run init-admin
npm start
```

Remove the ADMIN_PASSWORD line from .env after initialization. The admin password is hashed in SQLite; the actual password is not stored there or sent to the browser. The initializer refuses to overwrite an existing account.

Open **http://localhost:3000/**. For admin login open **http://localhost:3000/admin-login.html**. Do not run the frontend using VS Code Live Server, because the Express server serves both the pages and same-origin APIs.

## 2. Register students and use the portal

1. Log in as the administrator you created.
2. Select **Register student** in the existing administrator sidebar.
3. Enter a registration number, full name, course, department, academic year, previously used OD hours (0–41), and an initial strong password. The registration number is unique; duplicates are rejected. No public self-registration is enabled, so only administrator-enrolled students may sign in.
4. Log out or use a separate browser profile. Open the student homepage and sign in with that registration number and password.
5. The dashboard displays stored student details, used/pending/available hours, application tracking and recent applications.
6. Choose **Apply for ODS**. Name/year and previously used hours come from the authenticated account. Attendance is still entered by the student, and must be greater than 80% (as in the original portal).
7. Upload a JPG/JPEG/PNG certificate up to 500 KB, provide a reason, choose OD hours and dates, submit.
8. The final page displays the reference, requested hours, status and the student's unique QR code. The administrator can approve/reject the request as before. Rejected requests free their reserved hours. A recent receipt and QR can be reopened from the dashboard.

## 3. ODS hours rule

As clarified: **one period = one OD = one displayed hour; total allowance 41 hours per student**. This is a period-based credit, not a claim that every actual class period lasts 60 minutes. A request for 4 periods becomes 4 OD hours, with no multiplication by days or 24. The previous integer request and eligibility logic is retained. Pending and approved requests count against the limit. Prior used hours entered by an administrator are the baseline. The server checks the allowance in a SQLite transaction so concurrent requests cannot exceed the cap. The cap is per student account; no academic-term reset rule was provided.

## 4. QR codes and privacy

Each registered student receives a cryptographically random 48-character profile identifier stored permanently in SQLite. The final-page QR encodes the URL of `student-profile.html?id=...`, not the student's registration number, password, hash, session cookie, attendance, application or certificate. The profile endpoint allows only the student or an administrator unless the student explicitly checks the sharing checkbox on the receipt. With sharing enabled, anyone with the QR link can see the approved five fields: name, registration number, course, department and year. Uncheck the checkbox at any time to revoke public access. Identifiers stay the same across restarts; invalid identifiers are rejected. The dashboard provides access to the latest receipt and sharing control.

### Scan from your phone on the same Wi-Fi

The default QR uses localhost, which your laptop can open but a phone cannot. For a local demo, use the laptop's LAN IPv4 address (Windows: run `ipconfig` and find the Wi-Fi adapter's IPv4 address), e.g. **192.168.1.10** — replace this example with your actual address. Stop the server using Ctrl+C, set the following in `backend/.env`, and restart from the backend folder:

```dotenv
HOST=0.0.0.0
APP_ORIGIN=http://192.168.1.10:3000
PORT=3000
```

```powershell
npm start
```

Use the exact configured LAN address on the laptop and phone. If prompted by Windows, only allow the app on a trusted private network; do not open public internet ports. Both devices must be connected to the same network and the server must remain running. Open the latest receipt to regenerate the QR for the new address, and explicitly enable sharing to scan it from another device. Old printed QR codes use their original host address: keep the laptop IP stable or use a stable HTTPS hostname. For real student data use an authorized HTTPS deployment; local LAN HTTP is for synthetic-data demos, not production passwords/private records. After testing, restore HOST=127.0.0.1 and APP_ORIGIN=http://localhost:3000.

## 5. Persistent data and protection

- Default DB location: `backend/database/ods.sqlite` (plus temporary SQLite WAL/SHM files while running).
- Records remain after restarting Node or the laptop. Store it on your normal local disk, not in temporary folders.
- All student/admin/application and session records and normalized certificates are held in the SQLite file. The database is not in the public frontend directory. The private certificate endpoint requires an admin session.
- Login uses bcrypt password hashes; random opaque session tokens are stored only as SHA-256 hashes in SQLite. HTTP-only SameSite cookies are revoked on logout and expire after eight hours. HTTPS uses Secure cookies.
- Prepared SQL statements, registration uniqueness, parameter validation, upload decoding and re-encoding, rate limits, Helmet security headers, same-origin restrictions, per-account authorization and no-cache API headers protect the local implementation. Browser sessionStorage is used only for draft navigation and the last receipt reference, not permanent records. Sign-out clears it.
- Back up the database with the server stopped (copy the database directory, including any WAL/SHM files present). Keep it securely on your laptop. Do not commit the .env or real database. The delivered ZIP contains the schema and code but no actual student records or credentials.
- The old project used MongoDB/Cloudinary. No actual cloud export or credentials were provided, so no external records have been imported or deleted.
- Student enrollment is administrator-controlled. Attendance is still student-entered; this app does not connect to the university's attendance system. Production requires official identity verification, privacy policy, secure hosting, backup and access review.

## 6. Run the tests

```powershell
cd backend
npm test
```

The integration test uses a real, temporary SQLite file; it exercises administrator enrollment, duplicate/invalid records, student authentication and session revocation, private/public QR routes, actual QR PNG decoding, student-specific access control, certificate validation and retrieval, 41-hour limit, rejection/approval, CSV export and data persistence after closing/reopening the DB and restarting the HTTP server. It does not touch your real database.

For automated browser testing:

```powershell
npx playwright install chromium
npm run test:browser
```

The browser test drives real admin and student screens with synthetic data, requests a certificate, checks QR sharing and profile access, approves an application and checks layout at 390, 768 and 1440 pixels. If a supported Chromium executable is already installed, set CHROMIUM_PATH to its full path before running the test. The environment must permit Chromium to run.

## 7. Files

```
ods-management-system/
  frontend/                 original university style + additional student pages
    index.html              student login
    dashboard.html          student profile and ODS allowance
    student-details.html    verification
    ods-application.html    application
    success.html            receipt and QR
    student-profile.html    scan destination
    admin-login.html        admin login
    admin-dashboard.html    review and student enrollment
    css/   js/   assets/
  backend/
    server.js               Express, static serving, route protection
    database/schema.sql     SQLite definitions
    config/db.js            database initialization
    models/                 Student, Admin, Application, Session
    controllers/  routes/  middleware/  utils/
    scripts/initAdmin.js
    tests/
    package.json  package-lock.json  .env.example
  README.md
```

The original Vignan branding assets remain in frontend/assets. No frameworks are used for the frontend.

## 8. Verification results for this delivered version

- `npm test`: 7 tests passed, 0 failed, including a separate Node-process stop/start persistence test.
- `npm run test:browser`: 1 complete Chromium browser workflow passed using a compatible local Chromium binary, including responsive horizontal-overflow checks at viewport widths 390, 768 and 1440.
- The QR PNG was decoded by a QR decoder and the decoded identifier was matched to the stored student and profile route. A physical phone scan on your personal Wi-Fi was not performed; follow the LAN setup above.
- All data used in automated tests is fictional and lives in temporary databases. This project does not contain your actual student information.
#   o d s m a n a g e m e n t - s y s t e m  
 #   o d s s  
 #   V U o d s  
 #   V U o d s  
 #   v i  
 # vi
#   s a m  
 