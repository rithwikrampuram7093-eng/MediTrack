# MediTrack — Healthcare Patient Record Management System

## 1. Project Overview

**MediTrack** is a full-stack web application built with **Node.js**, **Express.js**, **MongoDB Atlas (Mongoose)**, and **React (Vite)**. It implements custom email/password authentication using **bcryptjs** and **JWT (JSON Web Tokens)**, strict **per-user patient record ownership**, and complete **Patient CRUD** management through a clean, responsive medical interface.

> **Scope Note:** Public registration creates **patient** accounts only. Role-specific doctor and admin workflows (including appointment booking and doctor-managed medical records) are not yet implemented; every registered user can manage only their own patient records.

## Live Demo

- **Frontend:** [https://medi-track-six-vert.vercel.app/](https://medi-track-six-vert.vercel.app/)
- **Backend API:** [https://meditrack-epqy.onrender.com](https://meditrack-epqy.onrender.com) (health-check endpoint)

---

## 2. Objectives

- Build a secure, backend-focused REST API using Express.js and MongoDB Atlas with clean MVC separation (`config`, `models`, `controllers`, `routes`, `middleware`).
- Implement custom authentication with password hashing (`bcryptjs`) and stateless JWT verification (`jsonwebtoken`) without relying on third-party authentication services.
- Keep all credentials and secrets outside source code using environment variables (`.env`).
- Enforce strict data ownership so authenticated users can only view, update, and delete patient records they created.
- Provide a clean, responsive React frontend connected exclusively to the live backend API (no mock patient data).

---

## 3. Technologies Used

### Backend (Root `package.json`)
| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js | Runtime (CommonJS) | JavaScript server runtime |
| Express.js | `^5.3.0` | HTTP server, routing, and middleware |
| MongoDB Atlas & Mongoose | `^9.13.6` | Cloud database and ODM schema modeling |
| bcryptjs | `^3.0.3` | Password salting, hashing, and comparison |
| jsonwebtoken | `^9.0.3` | JWT signing and verification |
| dotenv | `^18.0.10` | Loading environment variables from `.env` |
| cors | `^2.8.6` | CORS configured using the `CLIENT_URL` environment variable for the deployed frontend origin |

*(Root `package.json` also lists `mongodb` `^8.0.0`, though application code uses Mongoose directly.)*

### Frontend (`frontend/package.json`)
| Technology | Version | Purpose |
| --- | --- | --- |
| React & React DOM | `^19.3.1` | Component-based UI with functional components and hooks |
| Vite | `^8.4.5` | Dev server and production bundler |
| oxlint | `^1.98.0` | Frontend linting |
| Vanilla CSS (`index.css`) | — | Custom responsive medical theme and layout |

---

## 4. Project Folder Structure

```text
MediTrack/
├── config/
│   └── db.js                      # MongoDB Atlas connection using Mongoose
├── controllers/
│   ├── authController.js          # registerUser, loginUser, JWT generation
│   ├── patientController.js       # Owned Patient CRUD + input validation
│   ├── appointmentController.js   # Placeholder (future module)
│   ├── doctorController.js        # Placeholder (future module)
│   └── recordController.js        # Placeholder (future module)
├── middleware/
│   ├── authMiddleware.js          # authenticateUser (+ authorizeRoles helper for future use)
│   └── errorMiddleware.js         # Placeholder (future module)
├── models/
│   ├── User.js                    # User schema, password hashing, comparePassword()
│   ├── Patient.js                 # Patient schema with required createdBy owner ref
│   ├── Appointment.js             # Placeholder (future module)
│   ├── Doctor.js                  # Placeholder (future module)
│   └── MedicalRecord.js           # Placeholder (future module)
├── routes/
│   ├── authRoutes.js              # /api/auth routes
│   ├── patientRoutes.js           # /api/patients protected CRUD routes
│   ├── appointmentRoutes.js       # Placeholder (future module)
│   ├── doctorRoutes.js            # Placeholder (future module)
│   └── recordRoutes.js            # Placeholder (future module)
├── scripts/
│   └── createAdmin.js             # Placeholder (future module)
├── tests/
│   └── api.test.js                # Jest/Supertest API tests with safe model mocks
├── frontend/
│   ├── public/
│   │   └── favicon.svg            # App favicon
│   ├── .gitignore                 # Frontend Git ignore rules
│   ├── .oxlintrc.json             # oxlint configuration
│   ├── index.html                 # HTML entry (title: MediTrack — Patient Management)
│   ├── package.json               # React/Vite scripts and dependencies
│   ├── vite.config.js             # Vite configuration
│   └── src/
│       ├── api/
│       │   └── client.js          # Fetch wrapper with Bearer token & 401 handler
│       ├── utils/
│       │   └── storage.js         # sessionStorage helper for JWT and user info
│       ├── components/
│       │   ├── Alert.jsx          # Reusable success/error/warning banner
│       │   ├── Icons.jsx          # Lightweight inline SVG icons
│       │   ├── Layout.jsx         # Responsive sidebar, mobile top bar, logout
│       │   ├── PatientForm.jsx    # Reusable validated Add/Edit patient form
│       │   └── Spinner.jsx        # Loading indicator
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── PatientListPage.jsx
│       │   ├── AddPatientPage.jsx
│       │   └── EditPatientPage.jsx
│       ├── App.jsx                # Hash-based routing, auth guards, auto-logout
│       ├── index.css              # Responsive medical UI stylesheet
│       └── main.jsx               # React entry point
├── .env                           # Local environment secrets (ignored by Git)
├── .env.example                   # Blank environment variable template
├── .gitignore                     # Ignores node_modules/ and .env
├── package.json                   # Backend scripts and dependencies
├── README.md                      # Project documentation
└── server.js                      # Express app entry point
```

---

## 5. Features

### Implemented Backend Features
- Custom patient registration (`POST /api/auth/register`) and user login (`POST /api/auth/login`)
- Password hashing with `bcryptjs` and JWT signing/verification with `jsonwebtoken`
- Protected patient endpoints requiring a valid `Authorization: Bearer <token>` header
- Strict per-user patient record ownership (`createdBy` scoped on all read, update, and delete operations)
- Full Patient CRUD (`POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`)
- Input and schema validation (age range, optional email format/normalization, string field type checks, ObjectId checks, safe `req.body || {}` handling)
- CORS configured using the `CLIENT_URL` environment variable for the deployed frontend origin.
- MongoDB Atlas connection verified before the Express server starts listening

### Implemented Frontend Features
- **Login Page** connected to `POST /api/auth/login`
- **Patient Registration Page** connected to `POST /api/auth/register`
- **Dashboard Page** with live metrics computed from real database records (total patients, added in last 7 days, records with medical history, average age) and a recent patients table
- **Patient List Page** with live search (name, email, phone, gender, address, medical history), patient details modal, edit navigation, and inline delete confirmation
- **Add Patient & Edit Patient Pages** using a shared, validated `PatientForm` component
- **Logout & Automatic Session Expiry** — clears `sessionStorage` and redirects to Login on manual logout or HTTP `401`
- **Responsive Design** — desktop sidebar that collapses into a mobile top bar and slide-over drawer
- **Loading & Error States** — spinners, inline field errors, dismissible alert banners, and clear API error messages

---

## 6. Authentication and JWT Security

- **Public registration creates patient accounts only:** `controllers/authController.js` hardcodes `role: 'patient'` when calling `User.create(...)`, ignoring any role field sent by the client.
- **JWT creation:** On successful registration or login, `generateToken(user._id)` signs a token containing `{ id: userId }` using `process.env.JWT_SECRET` with `{ expiresIn: '1d' }`.
- **JWT verification (`middleware/authMiddleware.js`):**
  1. Reads `Authorization` header in `Bearer <token>` format.
  2. Checks that `process.env.JWT_SECRET` is configured.
  3. Verifies token signature and expiration using `jwt.verify(...)`.
  4. Queries MongoDB with `User.findById(decoded.id).select('-password')` so deleted users are rejected and password hashes are never loaded.
  5. Attaches the safe user object to `req.user`.
  6. Returns HTTP `401` for missing, malformed, invalid, or expired tokens, or deleted users.
- **Frontend token handling:** The React app stores the JWT and basic user info in `sessionStorage` (survives page refreshes in the same tab and clears automatically when the tab closes) and attaches `Authorization: Bearer <token>` on all `/api/patients` requests. Any `401` response clears the session and redirects back to `#/login`.
- **Future RBAC note:** `authorizeRoles(...roles)` is exported from `middleware/authMiddleware.js` for future use, but it is **not** wired to any routes yet. Doctor/admin functionality is not implemented.

---

## 7. Password Hashing

Passwords are never stored in plain text or returned in API responses:

- `models/User.js` uses a Mongoose `async` `pre('save')` hook (without `next()`, compatible with Mongoose 9).
- Hashing runs **only** when `this.isModified('password')` is true, preventing already-hashed passwords from being double-hashed on unrelated updates.
- Passwords are salted with `await bcrypt.genSalt(10)` and hashed with `await bcrypt.hash(this.password, salt)`.
- Registration enforces a minimum of **8 characters** and bcrypt's **72 UTF-8 byte** maximum (login also checks the 72-byte limit).
- During login, `authController.js` explicitly calls `.select('+password')` and verifies with `await user.comparePassword(password)`.
- Both `select: false` and a `toJSON` transform (`delete ret.password`) prevent password hashes from appearing in JSON responses.

---

## 8. Patient Record Ownership

Every patient record belongs strictly to the user who created it:

- **`models/Patient.js`** includes:
  ```javascript
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner user ID is required'],
    index: true,
  }
  ```
- **On Create (`POST /api/patients`):** `createdBy` is always set server-side to `req.user._id`. Any `createdBy` sent in `req.body` is ignored.
- **On Read All (`GET /api/patients`):** Queries `Patient.find({ createdBy: req.user._id }).sort({ createdAt: -1 })`.
- **On Read One (`GET /api/patients/:id`):** Queries `Patient.findOne({ _id: id, createdBy: req.user._id })`.
- **On Update (`PUT /api/patients/:id`):** Excludes `createdBy` from `allowedFields` and queries `Patient.findOneAndUpdate({ _id: id, createdBy: req.user._id }, updates, { returnDocument: 'after', runValidators: true })`.
- **On Delete (`DELETE /api/patients/:id`):** Queries `Patient.findOneAndDelete({ _id: id, createdBy: req.user._id })`.
- **Uniform `404` responses:** Missing records and records belonging to another user both return HTTP `404` (`{ "message": "Patient not found" }`), preventing users from probing whether another user's record ID exists.
- **Legacy records note:** Any patient documents inserted before `createdBy` was added will not appear in user queries and cannot be accessed through the API unless manually assigned a valid `User` `ObjectId` in MongoDB Atlas.

---

## 9. MongoDB Database Connection

- Database connection logic is isolated in `config/db.js`.
- `server.js` loads `.env` via `require('dotenv').config()` and connects to MongoDB only when run directly; importing the Express app for tests does not load `.env` or start the database connection.
- `connectDB()` verifies `process.env.MONGO_URI` exists, connects via `await mongoose.connect(mongoURI)`, logs the connected host and database name on success (never the URI or password), and prints common MongoDB Atlas troubleshooting checks on failure.
- `startServer()` calls `await connectDB()` **before** `app.listen(PORT, ...)`, exiting with status `1` if the database connection fails.

---

## 10. Environment Variables

Create a `.env` file in the **root `MediTrack/` folder**. Never commit `.env` to Git (it is excluded by `.gitignore`).

| Variable Name | Location | Required | Description |
| --- | --- | --- | --- |
| `PORT` | Root `.env` | Optional | Backend server port (defaults to `5000` if omitted) |
| `MONGO_URI` | Root `.env` | Yes | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Root `.env` | Yes | Strong secret string used to sign and verify JWT tokens |
| `VITE_API_URL` | `frontend/.env` | Optional | Backend API base URL for Vite (defaults to `http://localhost:5000`) |

Example template (use your own values locally):

```env
PORT=
MONGO_URI=
JWT_SECRET=
```

---

## 11. Installation and Setup Instructions

### Prerequisites
- **Node.js** (v18+ recommended; project runs with CommonJS on backend and ES modules on frontend)
- **npm**
- A **MongoDB Atlas** cluster with your database user credentials and IP address allowed under **Network Access**

### Steps
1. **Install backend dependencies** (from the root `MediTrack/` folder):
   ```powershell
   npm install
   ```
2. **Install frontend dependencies** (from the `frontend/` folder):
   ```powershell
   cd frontend
   npm install
   cd ..
   ```
3. **Configure environment variables:**
   Create `.env` in the root `MediTrack/` folder and set `PORT`, `MONGO_URI`, and `JWT_SECRET` (see Section 10).

### Run backend tests

From the root `MediTrack/` folder, run:
```powershell
npm test
```
Jest and Supertest exercise the API using mocked user and patient models. Tests do not load `.env` or connect to MongoDB, so no Atlas credentials or test database are needed.

---

## 12. How to Run Backend and Frontend

Run the backend and frontend in **two separate terminals**.

### Backend (from root `MediTrack/`)
```powershell
npm start
```
Runs `node server.js`. Wait until you see:
```text
MongoDB connected successfully! Host: <your-cluster-host> | Database: <your-db-name>
Server is running at http://localhost:5000
```

> **Note:** Because `npm start` uses plain `node server.js` (no auto-reload watcher), stop the server with `Ctrl + C` and run `npm start` again whenever you edit backend files.

### Frontend (from `MediTrack/frontend/`)
```powershell
cd frontend
npm run dev
```
Runs `vite` and serves the React application at `http://localhost:5173`.

### Frontend Lint & Build Commands (from `MediTrack/frontend/`)
```powershell
npm run lint     # Run oxlint checks
npm run build    # Create production bundle in frontend/dist/
npm run preview  # Preview the production build locally
```

*(The root `package.json` provides `npm test` for backend API tests; it currently has no lint script.)*

---

## 13. API Endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Auth Required | Description | Success Status |
| --- | --- | --- | --- | --- |
| `GET` | `/` | No | Health check (`{ message, status }`) | `200` |
| `POST` | `/api/auth/register` | No | Register a new **patient** account and return JWT + user | `201` |
| `POST` | `/api/auth/login` | No | Authenticate an existing user and return JWT + user | `200` |
| `POST` | `/api/patients` | Yes (`Bearer` JWT) | Create a patient record owned by the logged-in user | `201` |
| `GET` | `/api/patients` | Yes (`Bearer` JWT) | List all patient records owned by the logged-in user | `200` |
| `GET` | `/api/patients/:id` | Yes (`Bearer` JWT) | Get one patient record if owned by the logged-in user | `200` |
| `PUT` | `/api/patients/:id` | Yes (`Bearer` JWT) | Update one patient record if owned by the logged-in user | `200` |
| `DELETE` | `/api/patients/:id` | Yes (`Bearer` JWT) | Delete one patient record if owned by the logged-in user | `200` |

### Key Request/Response Formats
- **Register (`POST /api/auth/register`):** Body `{ name, email, password }` → `{ message, token, user: { id, name, email, role } }`
- **Login (`POST /api/auth/login`):** Body `{ email, password }` → `{ message, token, user: { id, name, email, role } }`
- **Patient Body (`POST` / `PUT`):** `{ patientName, age, gender?, phone?, email?, address?, medicalHistory? }`
- **List Patients (`GET /api/patients`):** `{ count, patients }`
- **Single Patient (`GET /:id`, `POST`, `PUT`, `DELETE`):** `{ patient }` (plus `message` on `POST`/`PUT`/`DELETE`)

---

## 14. Patient CRUD Workflow

1. **Register or Log In:** Navigate to `http://localhost:5173`. Create a new patient account (`#/register`) or sign in (`#/login`). The backend issues a JWT that the frontend stores in `sessionStorage`.
2. **View Dashboard (`#/dashboard`):** Loads `GET /api/patients` with the Bearer token and computes live summary stats and the 5 most recent records belonging to the user.
3. **Create a Patient (`#/patients/add`):** Fill out `PatientForm` (name and age required) and submit to `POST /api/patients`. The server attaches `createdBy: req.user._id`.
4. **List & Search Patients (`#/patients`):** Displays the user's own patient records sorted newest-first, with client-side search across name, email, phone, gender, address, and medical history. Click a patient's name to open the detail modal.
5. **Update a Patient (`#/patients/edit/:id`):** Loads the record via `GET /api/patients/:id`, pre-fills `PatientForm`, and submits changes to `PUT /api/patients/:id` (ownership cannot be changed).
6. **Delete a Patient:** Click **Delete** on a row, then confirm inline to call `DELETE /api/patients/:id`. The record is removed from MongoDB and the UI updates immediately.
7. **Log Out:** Click **Log out** to clear `sessionStorage` and return to `#/login`.

---

## 15. Validation and Error Handling

### Authentication Validation (`controllers/authController.js` & `models/User.js`)
- Uses safe destructuring (`req.body || {}`) so missing JSON bodies return HTTP `400` instead of `500`.
- Requires non-empty string `name`, `email`, and `password` on registration; valid non-empty strings on login.
- Normalizes email to lowercase and trims whitespace.
- Enforces password length between **8 characters** and **72 UTF-8 bytes**.
- Rejects duplicate emails with HTTP `409` (checks both `findOne` and MongoDB duplicate key error `11000`).
- Returns identical generic `401` errors (`"Invalid email or password"`) on unknown email or wrong password.

### Patient Validation (`controllers/patientController.js` & `models/Patient.js`)
- Uses safe destructuring (`req.body || {}`) and allow-listed update fields (rejects empty updates with `400`).
- **`patientName`:** Required, non-empty string, trimmed.
- **`age`:** Required finite number between **`0` and `150`** (rejects `null`, `''`, whitespace strings, booleans, arrays, `NaN`, `Infinity`, `< 0`, and `> 150`).
- **`email`:** Optional; when provided, must be a string, is trimmed and lowercased, and non-empty values must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
- **`gender`, `phone`, `address`, `medicalHistory`:** Optional; when provided, must be strings and are trimmed.
- **ObjectId check:** Validates `:id` with `mongoose.Types.ObjectId.isValid(id)` before querying (`400` on malformed IDs).

### Common HTTP Status Codes
- `200` / `201` — Success / resource created
- `400` — Invalid input, missing required fields, malformed ID, or Mongoose validation error
- `401` — Missing, invalid, or expired JWT, or invalid login credentials
- `404` — Patient record not found or belongs to another user
- `409` — Email already registered
- `500` — Unexpected server error (returns generic message without exposing secrets or stack traces)

---

## 16. Future Enhancements

The project folder includes placeholder files reserved for upcoming milestones:

- **Doctor & Admin Role-Based Access Control (RBAC):** Wire `authorizeRoles` into protected routes and implement `scripts/createAdmin.js` to create privileged accounts safely.
- **Doctor Profiles Module:** Implement `models/Doctor.js`, `controllers/doctorController.js`, and `routes/doctorRoutes.js`.
- **Appointment Scheduling Module:** Implement `models/Appointment.js`, `controllers/appointmentController.js`, and `routes/appointmentRoutes.js`.
- **Medical Records Module:** Implement `models/MedicalRecord.js`, `controllers/recordController.js`, and `routes/recordRoutes.js`.
- **Centralized Error Handling:** Implement `middleware/errorMiddleware.js` for consistent JSON `404` and error responses in `server.js`.
- **Security & Tooling Hardening:** Migrate JWT storage to HttpOnly `Secure` `SameSite` cookies, add rate limiting on `/api/auth/*` and `helmet`, configure `CORS` origin via environment variable, add a backend `"dev": "node --watch server.js"` script, and remove unused `cors` from `frontend/package.json`.
