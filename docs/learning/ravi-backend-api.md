# Ravi — Backend Development and API Management

## Study these files

| File | What to look for |
| --- | --- |
| `server.js` | Express setup, middleware order, route mounting, and startup |
| `routes/authRoutes.js` | Auth URL-to-controller mapping |
| `routes/patientRoutes.js` | Protected CRUD URL-to-controller mapping |
| `controllers/authController.js` | Auth validation and response formats |
| `controllers/patientController.js` | Patient validation, ownership, and CRUD responses |
| `middleware/authMiddleware.js` | Authentication and optional role authorization |
| `middleware/errorMiddleware.js` | JSON response for unmatched routes and unexpected errors |
| `config/db.js` | MongoDB startup connection |
| `tests/api.test.js` | Request-level API tests with mocked models |

## Main code flow

1. Express parses JSON and mounts `/api/auth` and `/api/patients`.
2. A route maps an HTTP method/path to a controller function. Patient routes first run `authenticateUser`.
3. Controllers validate input, use models, and return JSON with the established status and response shape.
4. Patient query filters include `req.user._id`, preserving ownership.
5. Unmatched URLs pass through `notFound`; unexpected errors reach `errorHandler`.
6. Supertest sends HTTP requests to the exported Express app without starting MongoDB; Jest mocks the models.

## How this connects to other modules

The backend is the contract between React and MongoDB. Routes define URLs, controllers enforce validation and response shape, middleware establishes identity, and models handle persistence. `frontend/src/api/client.js` depends on these URL and payload contracts.

## Practical exercises

1. Trace `POST /api/patients` through route middleware, controller validation, model create, and response.
2. Add a request test for an invalid patient ID and identify the expected status.
3. Add a test for the JSON 404 route response.
4. Compare create and update validation. Explain why update fields are allow-listed.
5. Add a new optional patient field only after tracing its schema, validation, form, API payload, and test implications.

## Viva questions and answers

**Q: What is the difference between a route and a controller?**
A: A route matches an HTTP method and URL. A controller performs the request's application work and sends the response.

**Q: Why use middleware for authentication?**
A: It makes identity checks reusable and ensures protected handlers receive a verified `req.user`.

**Q: Why allow-list update fields?**
A: It prevents callers from changing internal fields such as the record owner or timestamps.

**Q: What does Supertest do here?**
A: It makes HTTP requests to the Express app so tests can check status codes and JSON responses.

**Q: Why are database models mocked in API tests?**
A: Tests stay deterministic and do not need a live MongoDB database or production credentials.
