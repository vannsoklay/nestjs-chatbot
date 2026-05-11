# Testing the New Standardized API Response Format

This guide shows how to test the new standardized response format that wraps all API responses.

## Response Format

### Success Response
```json
{
  "status": true,
  "data": {} | [],
  "message": "Success message"
}
```

### Error Response
```json
{
  "status": false,
  "message": "Error description"
}
```

## Testing with cURL

### 1. Register a New User (Success)
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"John Doe\", \"email\": \"john@example.com\", \"password\": \"password123\"}"
```

**Expected Response:**
```json
{
  "status": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "65abc123...",
      "name": "John Doe",
      "username": "johndoe",
      "email": "john@example.com"
    }
  },
  "message": "User registered successfully"
}
```

### 2. Register with Existing Email (Error - 409)
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"Jane Doe\", \"email\": \"john@example.com\", \"password\": \"password123\"}"
```

**Expected Response:**
```json
{
  "status": false,
  "message": "Email already exists"
}
```

### 3. Login (Success)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"john@example.com\", \"password\": \"password123\"}"
```

**Expected Response:**
```json
{
  "status": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "65abc123...",
      "name": "John Doe",
      "username": "johndoe",
      "email": "john@example.com"
    }
  },
  "message": "Login successful"
}
```

### 4. Login with Wrong Password (Error - 401)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"john@example.com\", \"password\": \"wrongpassword\"}"
```

**Expected Response:**
```json
{
  "status": false,
  "message": "Invalid credentials"
}
```

### 5. Get Profile with Valid Token (Success)
```bash
# Replace YOUR_TOKEN with the actual token from login
curl -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**
```json
{
  "status": true,
  "data": {
    "_id": "65abc123...",
    "name": "John Doe",
    "username": "johndoe",
    "email": "john@example.com",
    "isOnline": true,
    "lastSeen": "2026-02-07T10:30:00.000Z",
    "createdAt": "2026-02-07T09:00:00.000Z"
  },
  "message": "Profile retrieved successfully"
}
```

### 6. Get Profile without Token (Error - 401)
```bash
curl -X GET http://localhost:3000/auth/profile
```

**Expected Response:**
```json
{
  "status": false,
  "message": "Unauthorized"
}
```

### 7. Validation Error Example (Error - 400)
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"invalid-email\", \"password\": \"123\"}"
```

**Expected Response:**
```json
{
  "status": false,
  "message": "name should not be empty, email must be an email, password must be longer than or equal to 6 characters"
}
```

## Testing with Postman

1. **Import the Swagger JSON** from `http://localhost:3000/api-json`
2. All responses will now follow the standardized format
3. Check both success (200, 201) and error (400, 401, 403, 404, 409) responses

## Testing with Swagger UI

1. Navigate to `http://localhost:3000/api`
2. Use the "Authorize" button to add your JWT token
3. Try different endpoints and observe:
   - All success responses wrapped in `{status: true, data, message}`
   - All error responses formatted as `{status: false, message}`

## What Changed

### Before (Old Format)
```json
// Success
{
  "accessToken": "...",
  "user": {...}
}

// Error
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### After (New Format)
```json
// Success
{
  "status": true,
  "data": {
    "accessToken": "...",
    "user": {...}
  },
  "message": "User registered successfully"
}

// Error
{
  "status": false,
  "message": "Unauthorized"
}
```

## Affected Areas

✅ **All HTTP endpoints** are now standardized
❌ **WebSocket events** remain unchanged (not affected by HTTP interceptor)

## Custom Success Messages

Some endpoints have custom success messages via the `@ResponseMessage` decorator:

- `POST /auth/register` → "User registered successfully"
- `POST /auth/login` → "Login successful"
- `GET /auth/profile` → "Profile retrieved successfully"
- `POST /auth/logout` → "Logout successful"
- `POST /rooms/:roomId/messages` → "Message sent successfully"
- `GET /rooms/:roomId/messages` → "Messages retrieved successfully"

Endpoints without custom messages default to "Success".

## Start the Server

```bash
npm run start:dev
```

Server runs on http://localhost:3000
Swagger UI available at http://localhost:3000/api
