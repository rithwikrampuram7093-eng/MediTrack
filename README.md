# MediTrack

MediTrack is a React and Express application for patient account authentication and patient record management. Users register or log in, then create, view, update, and delete records they own. The backend uses MongoDB through Mongoose and checks record ownership on every patient operation.

## Implemented scope

- Email and password registration and login. Public registration creates patient accounts only.
- Password hashing with `bcryptjs` and signed, one day JWTs.
- Protected profile read/update and current-password-verified password changes.
- Server-defined `admin`, `doctor`, `patient`, and `receptionist` roles; public signup cannot choose a privileged role.
- Authentication endpoint throttling and baseline API security headers.
- JWT protected, owner scoped patient CRUD.
- Responsive React pages for authentication, dashboard, patient search, and patient forms.
- Jest and Supertest API tests using mocked database models.

Doctor, appointment, medical-record, and their related route/controller/model files remain placeholders. No doctor, appointment, or record endpoints are mounted. Role-specific management workflows, forgot/reset password, dashboard analytics, notifications, reports, and document uploads are not implemented yet. The `authorizeRoles()` middleware is available for future protected routes but no role-specific module routes currently use it.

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
├── controllers/            # Auth and patient request handlers
├── middleware/             # JWT authorization, auth throttling, and Express error responses
├── models/                 # Mongoose User and Patient models; future placeholders
├── routes/                 # Mounted auth and patient routes; future placeholders
├── scripts/                # Future admin setup placeholder
├── tests/                  # Jest/Supertest API tests
├── docs/learning/          # Four beginner learning guides
├── frontend/
│   ├── public/             # Static assets
│   └── src/
│       ├── api/            # Fetch client and endpoint functions
│       ├── components/     # Shared React UI components
│       ├── hooks/          # Shared data loading hooks
│       ├── pages/          # Login, registration, dashboard, patient pages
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
| `POST` | `/api/patients` | Bearer JWT | Create an owned patient record |
| `GET` | `/api/patients` | Bearer JWT | List records owned by the user |
| `GET` | `/api/patients/:id` | Bearer JWT | Read one owned record |
| `PUT` | `/api/patients/:id` | Bearer JWT | Update one owned record |
| `DELETE` | `/api/patients/:id` | Bearer JWT | Delete one owned record |

Registration accepts `{ "name": "...", "email": "...", "password": "..." }`. Login accepts `{ "email": "...", "password": "..." }`. Successful auth returns `{ message, token, user: { id, name, email, role } }`.

Patient create/update fields are `patientName`, `age`, `gender`, `phone`, `email`, `address`, and `medicalHistory`. Name and age are required when creating a record. List returns `{ count, patients }`; a single-record operation returns `{ patient }`, with a `message` on create, update, and delete. Existing controller validation and response formats are described in the code and exercised by API tests.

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
