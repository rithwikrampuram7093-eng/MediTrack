# Harsha — Database Management

## Study these files

| File | What to look for |
| --- | --- |
| `config/db.js` | Required `MONGO_URI`, connection setup, and safe connection logging |
| `models/User.js` | User schema, unique email, timestamps, and password rules |
| `models/Patient.js` | Patient fields, age/email validation, timestamps, and `createdBy` reference |
| `controllers/patientController.js` | Mongoose create/find/update/delete calls and owner filters |
| `server.js` | Database connection happens before the server listens |
| `tests/api.test.js` | Mocked model behavior and owner-isolation coverage |
| `.env.example` | Placeholder variable names; never copy real credentials into source control |

## Main code flow

1. `server.js` loads environment variables when started directly.
2. `startServer` calls `connectDB` before `app.listen`.
3. Mongoose connects with `MONGO_URI` and uses the `User` and `Patient` schemas to validate documents.
4. Patient creation stores `createdBy` from the authenticated user. Reads, updates, and deletes include both the record ID and owner ID in the query.
5. Mongoose timestamps add `createdAt` and `updatedAt`; the frontend uses them for display and dashboard summaries.

## How this connects to other modules

Routes call controllers, and controllers call Mongoose models. `authenticateUser` supplies the owner identity before a patient controller runs. The frontend receives JSON documents from the API, but it cannot choose or change the trusted owner field.

## Practical exercises

1. Draw the `Patient` document shape and mark which fields are required and optional.
2. Trace `GET /api/patients/:id` and identify where the owner constraint is applied.
3. Explain what the `createdBy` `ref: 'User'` means and why the database index is useful.
4. Use a mocked test case to show that a second user cannot update the first user's record.
5. Review database startup errors and identify which messages are safe to log. Never print a connection URI.

## Viva questions and answers

**Q: What is Mongoose?**
A: It is an object data modeling library that maps JavaScript models to MongoDB collections and supports schemas and validation.

**Q: What does `timestamps: true` do?**
A: Mongoose maintains `createdAt` and `updatedAt` values on the document.

**Q: Why is `createdBy` required?**
A: Every patient record must have a known owner so the API can enforce per-user access.

**Q: Why combine `_id` and `createdBy` in a query?**
A: It checks record identity and ownership together. A user cannot access another person's record by guessing its ID.

**Q: Why should credentials stay in environment settings?**
A: Source code and Git history can be shared. Environment settings keep database credentials and signing secrets out of committed files.
