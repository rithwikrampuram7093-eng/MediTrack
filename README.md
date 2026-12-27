# MediTrack

MediTrack is a React and Express healthcare management application with patient account authentication, owner-scoped patient records, and role-protected doctor and department directories. The backend uses MongoDB through Mongoose.

## Implemented scope

- Email and password registration and login. Public registration creates patient accounts only.
- Password hashing with `bcryptjs` and signed, one day JWTs.
- Protected profile read/update and current-password-verified password changes.
- Server-defined `admin`, `doctor`, `patient`, and `receptionist` roles; public signup cannot choose a privileged role.
- Authentication endpoint throttling and baseline API security headers.
- JWT protected, owner scoped patient CRUD.
- Admin-managed doctor profiles with specialization, qualifications, experience, department, fee, contact details, availability, filtering, pagination, and deactivation.
- Department CRUD for admins, department assignment through doctor profile edits, and paginated doctor lists within each department.
- Role-scoped doctor access: patients see active doctors, doctors see their own linked profile, and receptionists/admins can browse profiles.
- Responsive React pages for authentication, dashboard, patient search, and patient forms.
- Responsive doctor directory/detail/editor and admin department management screens.
- Jest and Supertest API tests using mocked database models.

Appointments, medical records, prescriptions, and their related modules remain placeholders and are not implemented in this increment. Forgot/reset password, dashboard analytics, notifications, reports, and document uploads also remain incomplete. Doctor profiles do not create login accounts; an existing Doctor account with the same email is linked automatically. Doctor accounts must be provisioned separately, and role promotion is not available through public registration or profile APIs.

## Technologies

| Area | Tools |
| --- | --- |
| Frontend | React 19, Vite, JavaScript, CSS, oxlint |
| Backend | Node.js, Express 5, CommonJS |
| Database | MongoDB, Mongoose |
| Authentication | bcryptjs, jsonwebtoken |
| Tests | Jest, Supertest |
| Deployment targets | Vercel static frontend, Render Node service |

## Folder structure

```text
MediTrack/
├── config/                 # MongoDB connection
├── controllers/            # Auth, patient, doctor, and department handlers
├── middleware/             # JWT authorization, auth throttling, and Express error responses
├── models/                 # Mongoose User, Patient, Doctor, and Department models
├── routes/                 # Auth, patient, doctor, and department REST endpoints
├── scripts/                # Future admin setup placeholder
├── tests/                  # Jest/Supertest API tests
├── docs/learning/          # Four beginner learning guides
├── frontend/
│   ├── public/             # Static assets
│   └── src/
│       ├── api/            # Fetch client and endpoint functions
│       ├── components/     # Shared React UI components
│       ├── hooks/          # Shared data loading hooks
│       ├── pages/          # Auth, dashboard, patient, doctor, and department pages
│       └── utils/          # Browser storage and formatting helpers
├── .env.example            # Backend variable names and safe placeholders
├── package.json            # Backend scripts and dependencies
└── server.js               # Express app and server startup
```

## Requirements and installation

Use Node.js 18 or newer, npm, and a MongoDB database accessible to the backend.

```sh
# From the repository root
npm install

# Install the frontend dependencies
cd frontend
npm install
```

Copy `.env.example` to `.env` in the repository root and replace the placeholders with your local values. Copy `frontend/.env.example` to `frontend/.env` if you need a non-default API URL. Do not commit either `.env` file.

### Environment variables

| Variable | Used by | Required | Purpose |
| --- | --- | --- | --- |
| `MONGO_URI` | Backend | Yes | MongoDB connection string |
| `JWT_SECRET` | Backend | Yes | Secret used to sign and verify JWTs |
| `PORT` | Backend | No | Listening port; defaults to `5000` |
| `CLIENT_URL` | Backend | No | Allowed browser origin; defaults to `http://localhost:5173` |
| `VITE_API_URL` | Frontend build | No | Backend base URL; defaults to `http://localhost:5000` |

The example files contain placeholders only. Use a long, private random value for `JWT_SECRET` and keep all real credentials in local or hosting environment settings.

### Run locally

Start the backend in one terminal from the repository root:

```sh
npm start
```

Start the frontend in another terminal:

```sh
cd frontend
npm run dev
```

Vite prints the local frontend URL. The backend connects to MongoDB before it begins listening. For backend code changes, restart `npm start`.

## API

Local base URL: `http://localhost:5000`.

| Method | Endpoint | Auth | Result |
| --- | --- | --- | --- |
| `GET` | `/` | No | API health message |
| `POST` | `/api/auth/register` | No | Create patient account and return token/user |
| `POST` | `/api/auth/login` | No | Verify credentials and return token/user |
| `GET` | `/api/auth/me` | Bearer JWT | Read the authenticated user's public profile |
| `PATCH` | `/api/auth/me` | Bearer JWT | Update the authenticated user's name and/or email |
| `PATCH` | `/api/auth/password` | Bearer JWT | Change password after verifying the current password |
| `GET` | `/api/doctors` | Bearer JWT | Search/filter and paginate doctors within the caller's role scope |
| `GET` | `/api/doctors/:id` | Bearer JWT | Read a permitted doctor profile |
| `POST` | `/api/doctors` | Admin | Create a doctor profile; links an existing Doctor account matching the email |
| `PATCH` | `/api/doctors/:id` | Admin | Update profile and assign its department |
| `PATCH` | `/api/doctors/:id/status` | Admin | Activate/deactivate a doctor profile |
| `GET` | `/api/departments` | Bearer JWT | Search/filter and paginate departments with visible doctor counts |
| `GET` | `/api/departments/:id` | Bearer JWT | Read a department and paginated doctors assigned to it |
| `POST` | `/api/departments` | Admin | Create a department |
| `PATCH` | `/api/departments/:id` | Admin | Update department name or description |
| `DELETE` | `/api/departments/:id` | Admin | Delete a department only when no doctor profile references it |
| `POST` | `/api/patients` | Bearer JWT | Create an owned patient record |
| `GET` | `/api/patients` | Bearer JWT | List records owned by the user |
| `GET` | `/api/patients/:id` | Bearer JWT | Read one owned record |
| `PUT` | `/api/patients/:id` | Bearer JWT | Update one owned record |
| `DELETE` | `/api/patients/:id` | Bearer JWT | Delete one owned record |

Registration accepts `{ "name": "...", "email": "...", "password": "..." }`. Login accepts `{ "email": "...", "password": "..." }`. Successful auth returns `{ message, token, user: { id, name, email, role } }`.

Patient create/update fields are `patientName`, `age`, `gender`, `phone`, `email`, `address`, and `medicalHistory`. Name and age are required when creating a record. List returns `{ count, patients }`; a single-record operation returns `{ patient }`, with a `message` on create, update, and delete. Existing controller validation and response formats are described in the code and exercised by API tests.

Doctor create fields are `name`, `email`, `specialization`, `qualifications` (string array), `experience`, `department` (Department ObjectId), `consultationFee`, `phone`, and `availability` (`[{ day, startTime, endTime }]`, 24-hour local clinic time). Doctor list accepts `search`, `specialization`, `department`, `active`, `page`, and `limit` query parameters. Department list accepts `search`, `page`, and `limit`. Limits are capped at 100. Doctor writes are Admin-only; departments may be read by all authenticated roles but only Admins can create, edit, or delete them. Department deletion returns `409` while any doctor profile, including an inactive one, still references it; reassign those profiles first.

| Role | Doctor profiles | Departments |
| --- | --- | --- |
| Admin | Create, list, read, edit, activate/deactivate | Create, list, read, edit, delete when unused |
| Receptionist | List/read profiles, including inactive profiles | List/read |
| Doctor | Read own linked profile only | List/read |
| Patient | List/read active profiles only | List/read |

## Authentication and ownership flow

1. Registration normalizes the email and creates a `patient` role. The Mongoose `User` save hook hashes the password with bcrypt.
2. Login explicitly selects the hidden password hash and compares it with bcrypt. Both successful auth paths sign a one day JWT containing the user ID.
3. The frontend stores the token and public user fields in `sessionStorage` and sends `Authorization: Bearer <token>` on patient API calls.
4. `authenticateUser` verifies the JWT, loads a user without its password, and attaches that user to `req.user`.
5. Patient create sets `createdBy` from `req.user`. List/read/update/delete queries include that owner ID, so another account receives no access to the record.
6. A protected API `401` clears the browser session and returns the app to login.
7. Profile changes use the authenticated user document and only accept name/email fields; role changes cannot be made through public registration or profile updates.

Authentication throttling is process-local (10 register/login requests per IP per 15 minutes). It limits accidental or simple repeated attempts on a single Render process; it is not a distributed limiter for multi-instance deployments.

## Tests, lint, and build

Run the backend tests from the repository root:

```sh
npm test
```

Run frontend lint and production build from `frontend/`:

```sh
npm run lint
npm run build
```

The backend tests mock the database models and do not require MongoDB credentials. The frontend build output is `frontend/dist/`.

## Vercel and Render deployment notes

- **Vercel frontend:** set the project root to `frontend`, use `npm run build`, and publish `dist`. Set `VITE_API_URL=https://meditrack-epqy.onrender.com` for the existing backend.
- **Render backend:** use the repository root, build command `npm install`, and start command `npm start`. Configure `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL=https://medi-track-six-vert.vercel.app` in the service environment. Render supplies `PORT`.
- To permit local development and production origins together, set `CLIENT_URL` to a comma-separated list such as `http://localhost:5173,https://medi-track-six-vert.vercel.app`.
- Keep the API paths unchanged. Do not copy real credentials into source or commit `.env` files. No deployment or production settings were changed.

No deployment or production data was changed as part of this cleanup.

## Team learning guides

- [Rithwik — Authentication and Security](docs/learning/rithwik-auth-security.md)
- [Harsha — Database Management](docs/learning/harsha-database-management.md)
- [Ravi — Backend Development and API Management](docs/learning/ravi-backend-api.md)
- [Narthik — Frontend Development and Integration](docs/learning/narthik-frontend.md)
