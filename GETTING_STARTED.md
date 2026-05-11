# 🚀 Getting Started

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (running locally or use MongoDB Atlas)
- **Redis (v6 or higher)** - Required for presence management
- npm or yarn

## Quick Start

### 1. Install Redis

**Windows (WSL2):**
```bash
sudo apt install redis-server
sudo service redis-server start
```

**macOS:**
```bash
brew install redis
brew services start redis
```

**Docker:**
```bash
docker run -d -p 6379:6379 --name redis-chat redis:latest
```

**Verify:**
```bash
redis-cli ping  # Should return: PONG
```

See [REDIS_SETUP.md](REDIS_SETUP.md) for detailed Redis installation guide.

## Installation

1. **Install dependencies** (Already done!)
   ```bash
   npm install
   ```

2. **Configure environment variables**
   - Copy `.env.example` to `.env` (Already done!)
   - Update the values if needed:
     ```
     PORT=3000
     MONGODB_URI=mongodb://localhost:27017/chatbot
     JWT_SECRET=my-super-secret-jwt-key-2026
     REDIS_HOST=localhost
     REDIS_PORT=6379
     REDIS_PASSWORD=your-redis-password
     ```
   
   **Note:** Leave `REDIS_PASSWORD` empty if your Redis doesn't require authentication.

3. **Start MongoDB**
   - If using local MongoDB:
     ```bash
     mongod
     ```
   - Or use MongoDB Atlas cloud database

4. **Start Redis**
   ```bash
   # Check if running
   redis-cli ping
   
   # Start if needed
   sudo service redis-server start  # Linux/WSL2
   brew services start redis         # macOS
   docker start redis-chat          # Docker
   ```

5. **Run the application**
   ```bash
   # Development mode
   npm run start:dev
   ```

The server will start on `http://localhost:3000`

**📚 Swagger API Documentation:** `http://localhost:3000/api`

**🎨 Interactive Client UI:** `http://localhost:3000`

---

## 🎨 Using the Interactive Client

Visit **http://localhost:3000** to access the enhanced client interface with:

- **Real-time connection status** with live indicators
- **Online users list** with device count and avatars
- **Live statistics** showing online users and total connections
- **Activity log** with all events and timestamps
- **Multi-device support** - Open in multiple tabs to test

### Quick Test Flow:
1. Open `http://localhost:3000`
2. Register a new account or login
3. Click "Connect" to establish WebSocket connection
4. Open another browser tab/window with same URL
5. Login with same credentials and connect
6. See multi-device support in action!

---

## 📡 API Endpoints

### Authentication

#### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65abc123...",
    "email": "user@example.com"
  }
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65abc123...",
    "email": "user@example.com",
    "isOnline": false,
    "lastSeen": "2026-02-07T10:30:00.000Z"
  }
}
```

#### Get Profile (Protected)
```http
GET /auth/profile
Authorization: Bearer YOUR_JWT_TOKEN
```

**Response:**
```json
{
  "_id": "65abc123...",
  "email": "user@example.com",
  "isOnline": true,
  "lastSeen": "2026-02-07T10:30:00.000Z",
  "createdAt": "2026-02-07T09:00:00.000Z"
}
```

### Users

#### Get Online Users (Protected)
```http
GET /users/online
Authorization: Bearer YOUR_JWT_TOKEN
```

#### Get User by ID (Protected)
```http
GET /users/:id
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 🔌 WebSocket Events

**Connect to WebSocket:**
```
ws://localhost:3000
```

### Client → Server Events

#### Authenticate
```javascript
socket.emit('auth', { token: 'YOUR_JWT_TOKEN' });
// Or pass token in handshake:
const socket = io('http://localhost:3000', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});
```

#### Ping
```javascript
socket.emit('ping');
```

#### Get Online Users
```javascript
socket.emit('get:online-users');
```

### Server → Client Events

#### User Online
```javascript
socket.on('user:online', (data) => {
  console.log('User came online:', data);
  // { userId: '...', email: '...', timestamp: '...' }
});
```

#### User Offline
```javascript
socket.on('user:offline', (data) => {
  console.log('User went offline:', data);
  // { userId: '...', email: '...', timestamp: '...' }
});
```

#### Presence List
```javascript
socket.on('presence:list', (users) => {
  console.log('Online users:', users);
  // [{ userId: '...', email: '...', socketId: '...' }, ...]
});
```

#### Pong
```javascript
socket.on('pong', (data) => {
  console.log('Received pong:', data);
  // { timestamp: '...' }
});
```

---

## 🧪 Testing with Examples

### Using Swagger UI (Recommended)

1. Open `http://localhost:3000/api` in your browser
2. Click on any endpoint to expand it
3. For authentication endpoints (register/login):
   - Click "Try it out"
   - Fill in the request body
   - Click "Execute"
   - Copy the `accessToken` from the response

4. For protected endpoints:
   - Click the "Authorize" button at the top
   - Enter: `Bearer YOUR_ACCESS_TOKEN`
   - Click "Authorize"
   - Now you can test protected endpoints

### Using cURL

**Register:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**Get Profile:**
```bash
curl http://localhost:3000/auth/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Using JavaScript/TypeScript Client

```javascript
import io from 'socket.io-client';

// 1. Register/Login via API to get JWT token
const response = await fetch('http://localhost:3000/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'test@example.com',
    password: 'password123'
  })
});

const { accessToken } = await response.json();

// 2. Connect to WebSocket with JWT
const socket = io('http://localhost:3000', {
  auth: { token: accessToken }
});

// 3. Listen for connection
socket.on('connect', () => {
  console.log('Connected to WebSocket');
  
  // Authenticate
  socket.emit('auth');
});

// 4. Listen for presence events
socket.on('user:online', (data) => {
  console.log('User online:', data);
});

socket.on('user:offline', (data) => {
  console.log('User offline:', data);
});

socket.on('presence:list', (users) => {
  console.log('Online users:', users);
});

// 5. Send ping
setInterval(() => {
  socket.emit('ping');
}, 30000); // Every 30 seconds

socket.on('pong', (data) => {
  console.log('Pong received:', data);
});
```

---

## 📁 Project Structure

```
src/
├── auth/                       # Authentication module
│   ├── dto/
│   │   ├── login.dto.ts       # Login validation
│   │   └── register.dto.ts    # Registration validation
│   ├── guards/
│   │   ├── jwt-auth.guard.ts  # HTTP JWT guard
│   │   └── ws-jwt.guard.ts    # WebSocket JWT guard
│   ├── strategies/
│   │   └── jwt.strategy.ts    # JWT passport strategy
│   ├── auth.controller.ts      # Auth endpoints
│   ├── auth.service.ts         # Auth business logic
│   └── auth.module.ts
│
├── users/                      # Users module
│   ├── schemas/
│   │   └── user.schema.ts     # MongoDB user schema
│   ├── users.controller.ts     # User endpoints
│   ├── users.service.ts        # User business logic
│   └── users.module.ts
│
├── presence/                   # Presence tracking
│   ├── presence.service.ts     # Online/offline tracking
│   └── presence.module.ts
│
├── chat/                       # WebSocket gateway
│   ├── chat.gateway.ts         # Socket.IO handlers
│   └── chat.module.ts
│
├── app.module.ts               # Root module
└── main.ts                     # Application entry point
```

---

## ✅ Phase 1 Checklist

- [x] User registration with email/password
- [x] User login with JWT
- [x] Protected API routes
- [x] WebSocket authentication
- [x] User online detection on socket connect
- [x] User offline detection on socket disconnect
- [x] Broadcast presence updates to all users
- [x] Ping-pong mechanism
- [x] Get online users list
- [x] Store last seen timestamp
- [x] Swagger API documentation

---

## 📚 Swagger Quick Start

1. **Start the server:** `npm run start:dev`
2. **Open Swagger:** Navigate to `http://localhost:3000/api`
3. **Register a user:**
   - Expand `POST /auth/register`
   - Click "Try it out"
   - Modify the example JSON
   - Click "Execute"
   - **Copy the `accessToken`** from the response

4. **Authorize:**
   - Click the green "Authorize" button at the top right
   - Paste your token (Swagger automatically adds "Bearer" prefix)
   - Click "Authorize" then "Close"

5. **Try protected endpoints:**
   - Expand `GET /auth/profile` or `GET /users/online`
   - Click "Try it out" → "Execute"
   - You should now see successful responses!

---

## 🎯 Next Steps

Now that Phase 1 is complete, you can:

1. Test all endpoints and WebSocket events
2. Add a simple frontend to visualize online/offline users
3. Move to Phase 2: Add refresh tokens
4. Move to Phase 3: Add 1-1 messaging
5. Scale with Redis for production

---

## 🐛 Troubleshooting

### MongoDB Connection Error
- Make sure MongoDB is running on `mongodb://localhost:27017`
- Or update `MONGODB_URI` in `.env` to your MongoDB Atlas connection string

### JWT Authentication Fails
- Check that you're sending the token in the `Authorization` header as `Bearer YOUR_TOKEN`
- Verify the `JWT_SECRET` in `.env` matches the one used to sign tokens

### WebSocket Connection Fails
- Make sure you're authenticating with the `auth` event after connecting
- Verify the JWT token is valid and not expired (1 hour expiration)

---

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [MongoDB Mongoose](https://mongoosejs.com/)
- [JWT.io](https://jwt.io/)
