# Rithwik — Authentication and Security

## Study these files

| File | What to look for |
| --- | --- |
| `routes/authRoutes.js` | Public `POST /register` and `POST /login` routes |
| `controllers/authController.js` | Input checks, email normalization, duplicate handling, password comparison, and token creation |
| `models/User.js` | User fields, password exclusion, bcrypt save hook, and `comparePassword` |
| `middleware/authMiddleware.js` | Bearer token parsing, JWT verification, safe user lookup, and role helper |
| `server.js` | Where auth routes and JSON/error middleware are connected |
| `frontend/src/api/client.js` | Auth request functions and protected request header creation |
| `frontend/src/utils/storage.js` | Session storage read/write/clear behavior |
| `frontend/src/App.jsx` | Auth state, route guarding, logout, and expiry handling |
| `tests/api.test.js` | Auth behavior and patient requests with bearer tokens |

## Main code flow

1. `RegisterPage` sends name, email, and password through `authApi.register`.
2. `registerUser` validates input and normalizes email. It always assigns `role: 'patient'`.
3. `User.create` runs the `User` pre-save hook, which salts and hashes the password with bcrypt.
4. `generateToken` signs the user ID with `JWT_SECRET`. The response includes the token and public user fields, not the password.
5. `App` stores that response through `authStorage.saveSession`.
6. Patient requests include a Bearer token. `authenticateUser` verifies it and loads the user with password excluded.
7. On a `401`, the API client calls the handler in `App`, which clears session data and returns to login.

## How this connects to other modules

Authentication establishes `req.user`. Patient routes require `authenticateUser`, and the patient controller uses `req.user._id` to set or check record ownership. The frontend API client adds the token; pages do not build authorization headers themselves.

## Practical exercises

1. Trace a registration request from the React form to the JSON response. Write down each file it passes through.
2. In a local test, submit an uppercase email and confirm the returned email is lowercase.
3. Add a test for a missing Bearer token and confirm the result is `401`.
4. Explain why registration ignores a client-supplied `role` field.
5. Find each place that prevents a password hash from being returned or loaded by default.

## Viva questions and answers

**Q: Why hash a password instead of encrypting it?**
A: Hashing is one-way. The app compares a new password to the stored hash instead of decrypting the stored value.

**Q: Why is the login query `.select('+password')`?**
A: The schema has `select: false` on password. Login needs the hash for comparison, while normal reads should omit it.

**Q: What does the JWT contain?**
A: The current implementation signs an object containing the user ID and adds a one day expiry.

**Q: How does the backend know which user owns a request?**
A: The middleware verifies the token, looks up its user ID, and sets the safe user document on `req.user`.

**Q: Why does public registration force the patient role?**
A: A client must not be able to grant itself doctor or admin access by changing request JSON.
