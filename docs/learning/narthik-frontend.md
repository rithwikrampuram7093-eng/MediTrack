# Narthik — Frontend Development and Integration

## Study these files

| File | What to look for |
| --- | --- |
| `frontend/src/main.jsx` | React entry point and global stylesheet import |
| `frontend/src/App.jsx` | Hash routes, auth guard, navigation, and session expiry handling |
| `frontend/src/api/client.js` | API base URL, fetch wrapper, errors, and auth/patient endpoint helpers |
| `frontend/src/utils/storage.js` | Token and user session storage |
| `frontend/src/hooks/usePatients.js` | Shared patient list loading, refresh, and error state |
| `frontend/src/components/PatientForm.jsx` | Shared add/edit form, validation, and payload creation |
| `frontend/src/components/Layout.jsx` | Shared navigation shell and responsive menu |
| `frontend/src/pages/` | Login, registration, dashboard, patient list, add, and edit screens |
| `frontend/src/index.css` | Existing responsive visual design and component styles |
| `frontend/.env.example` | Placeholder for the public API base URL used at build time |

## Main code flow

1. `main.jsx` mounts `App` inside React Strict Mode.
2. `App` reads the session, parses the URL hash, and renders public auth pages or the signed-in layout.
3. A page calls a named function in `api/client.js`; the shared request function serializes JSON, adds a Bearer token when requested, and parses API errors.
4. Patient list/dashboard use `usePatients` to load and refresh the authenticated patient's records.
5. Add and edit pages share `PatientForm`. The form validates and sends the same patient fields the backend accepts.
6. On `401`, the API client notifies `App`, which clears the session and navigates to login.

## How this connects to other modules

The React app depends on the backend's paths and JSON response shapes. The API layer is the only place that handles `fetch` and authorization headers. The backend remains responsible for security and ownership; hiding a button in React is not an access control check.

## Practical exercises

1. Follow a patient list refresh from the button to the API response and rendered table.
2. Change a form label or validation message while keeping submitted field names unchanged.
3. Explain what happens when the API responds with `401`.
4. Use the browser dev tools to inspect a request body and response. Do not share or save a real token.
5. Run `npm run lint` and `npm run build` from `frontend/`; resolve any new warnings before making a commit.

## Viva questions and answers

**Q: Why is API code separate from page components?**
A: It keeps network details and endpoint paths in one place, making pages simpler and easier to update.

**Q: What is a controlled React input?**
A: An input whose displayed value comes from React state and whose change handler updates that state.

**Q: Why share `PatientForm` between add and edit?**
A: Both workflows use the same fields and validation, so one component keeps them consistent.

**Q: What does `sessionStorage` do?**
A: It stores browser data for the current tab session and survives page refreshes in that tab.

**Q: Does the frontend protect patient ownership?**
A: No. The backend checks the verified user ID in each patient database query. Frontend checks only guide the user experience.
