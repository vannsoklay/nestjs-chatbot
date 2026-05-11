# 🔌 WebSocket Events Reference

Quick reference for all Socket.IO events in the chat system.

---

## 📤 Client → Server Events

### `auth`
Authenticate the WebSocket connection with JWT token.

**When:** After connecting, before any other events
**Requires:** JWT token in handshake auth
**Response:** `auth:success` or `auth:error`

```javascript
socket.emit('auth');
```

---

### `ping`
Test connection and keep-alive.

**When:** Periodically (e.g., every 30 seconds)
**Response:** `pong`

```javascript
socket.emit('ping');
```

**Response:**
```javascript
socket.on('pong', (data) => {
  console.log(data.timestamp); // Server timestamp
});
```

---

### `get:online-users`
Request current list of online users.

**When:** On demand or periodic refresh
**Response:** `presence:list`

```javascript
socket.emit('get:online-users');
```

---

### `leave`
Gracefully disconnect from chat.

**When:** User manually leaves
**Response:** `leave:success`, then disconnect

```javascript
socket.emit('leave');
```

---

## 📥 Server → Client Events

### `connected`
Initial connection established.

**When:** Immediately after socket connects
**Before:** Authentication

```javascript
socket.on('connected', (data) => {
  console.log(data.socketId);   // Your socket ID
  console.log(data.timestamp);  // Connection time
  console.log(data.message);    // Instructions
});
```

**Example Data:**
```json
{
  "socketId": "abc123xyz",
  "timestamp": "2026-02-07T10:30:00.000Z",
  "message": "Connected to server. Please authenticate."
}
```

---

### `auth:success`
Authentication successful.

**When:** After successful `auth` event

```javascript
socket.on('auth:success', (data) => {
  console.log(data.userId);           // Your user ID
  console.log(data.email);            // Your email
  console.log(data.onlineUsersCount); // How many users online
});
```

**Example Data:**
```json
{
  "status": "authenticated",
  "userId": "65abc123def456",
  "email": "user@example.com",
  "onlineUsersCount": 5
}
```

---

### `auth:error`
Authentication failed.

**When:** JWT invalid, expired, or missing

```javascript
socket.on('auth:error', (data) => {
  console.log(data.message); // Error description
  console.log(data.error);   // Error details
});
```

**Example Data:**
```json
{
  "message": "Authentication failed",
  "error": "Invalid token"
}
```

---

### `user:online`
Another user came online.

**When:** Any user connects and authenticates
**Broadcast:** To all connected clients

```javascript
socket.on('user:online', (data) => {
  console.log(data.userId);    // User ID
  console.log(data.email);     // User email
  console.log(data.socketId);  // Their socket ID
  console.log(data.timestamp); // When they connected
});
```

**Example Data:**
```json
{
  "userId": "65abc456def789",
  "email": "alice@example.com",
  "socketId": "xyz789abc",
  "timestamp": "2026-02-07T10:35:00.000Z"
}
```

---

### `user:offline`
A user went offline.

**When:** User disconnects from ALL devices
**Broadcast:** To all connected clients

**Note:** Only fires when user has NO remaining devices

```javascript
socket.on('user:offline', (data) => {
  console.log(data.userId);    // User ID
  console.log(data.email);     // User email
  console.log(data.socketId);  // Last socket ID
  console.log(data.timestamp); // When they disconnected
});
```

**Example Data:**
```json
{
  "userId": "65abc456def789",
  "email": "alice@example.com",
  "socketId": "xyz789abc",
  "timestamp": "2026-02-07T10:45:00.000Z"
}
```

---

### `presence:list`
List of currently online users.

**When:** 
- After successful authentication
- In response to `get:online-users`

```javascript
socket.on('presence:list', (users) => {
  users.forEach(user => {
    console.log(user.userId);      // User ID
    console.log(user.email);       // Email
    console.log(user.deviceCount); // Number of devices
    console.log(user.connectedAt); // First connection time
  });
});
```

**Example Data:**
```json
[
  {
    "userId": "65abc123",
    "email": "alice@example.com",
    "deviceCount": 2,
    "connectedAt": "2026-02-07T10:00:00.000Z"
  },
  {
    "userId": "65abc456",
    "email": "bob@example.com",
    "deviceCount": 1,
    "connectedAt": "2026-02-07T10:15:00.000Z"
  }
]
```

---

### `pong`
Response to ping.

**When:** In response to `ping` event

```javascript
socket.on('pong', (data) => {
  console.log(data.timestamp); // Server timestamp
});
```

**Example Data:**
```json
{
  "timestamp": "2026-02-07T10:30:00.000Z"
}
```

---

### `leave:success`
Graceful disconnect confirmed.

**When:** In response to `leave` event
**After:** Socket will disconnect

```javascript
socket.on('leave:success', (data) => {
  console.log(data.message);   // Confirmation message
  console.log(data.timestamp); // Leave time
});
```

**Example Data:**
```json
{
  "message": "Successfully disconnected",
  "timestamp": "2026-02-07T10:50:00.000Z"
}
```

---

### `exception`
General WebSocket error.

**When:** Any WebSocket-level error occurs

```javascript
socket.on('exception', (error) => {
  console.log(error.message); // Error message
});
```

---

### `disconnect`
Socket disconnected.

**When:** Connection lost or manually closed

```javascript
socket.on('disconnect', (reason) => {
  console.log(reason); // Disconnect reason
});
```

**Common Reasons:**
- `"transport close"` - Network lost
- `"client namespace disconnect"` - Client called disconnect()
- `"server namespace disconnect"` - Server forced disconnect
- `"ping timeout"` - No ping received

---

## 🔄 Complete Connection Flow

```javascript
const socket = io('http://localhost:3000', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

// 1. Connection established
socket.on('connect', () => {
  console.log('✅ Connected');
  socket.emit('auth'); // Authenticate
});

// 2. Server confirms connection
socket.on('connected', (data) => {
  console.log('📡 Server acknowledged');
});

// 3. Authentication result
socket.on('auth:success', (data) => {
  console.log('🔐 Authenticated as', data.email);
});

// 4. Receive online users
socket.on('presence:list', (users) => {
  console.log('👥 Online users:', users.length);
});

// 5. Listen for presence changes
socket.on('user:online', (data) => {
  console.log('🟢', data.email, 'came online');
});

socket.on('user:offline', (data) => {
  console.log('🔴', data.email, 'went offline');
});

// 6. Heartbeat
setInterval(() => {
  socket.emit('ping');
}, 30000);

socket.on('pong', () => {
  console.log('🏓 Connection alive');
});

// 7. Disconnect
socket.on('disconnect', (reason) => {
  console.log('❌ Disconnected:', reason);
});
```

---

## 💡 Best Practices

### 1. Always Authenticate First
```javascript
socket.on('connect', () => {
  socket.emit('auth'); // Do this first!
});
```

### 2. Handle Reconnection
```javascript
socket.on('disconnect', () => {
  // Socket.IO auto-reconnects by default
  // But you may want to re-authenticate
});

socket.on('connect', () => {
  socket.emit('auth'); // Re-authenticate on reconnect
});
```

### 3. Implement Ping/Pong
```javascript
setInterval(() => {
  if (socket.connected) {
    socket.emit('ping');
  }
}, 30000); // Every 30 seconds
```

### 4. Update UI on Events
```javascript
socket.on('user:online', (data) => {
  addUserToList(data.userId, data.email);
  updateOnlineCount();
});

socket.on('user:offline', (data) => {
  removeUserFromList(data.userId);
  updateOnlineCount();
});
```

### 5. Handle Errors Gracefully
```javascript
socket.on('auth:error', (data) => {
  console.error('Auth failed:', data.message);
  // Redirect to login or show error
});

socket.on('exception', (error) => {
  console.error('Socket error:', error.message);
  // Show notification to user
});
```

---

## 🧪 Testing Events

### Test Authentication
```javascript
// Good token
socket.emit('auth');
// Expected: auth:success

// Bad token
const badSocket = io('http://localhost:3000', {
  auth: { token: 'invalid-token' }
});
badSocket.emit('auth');
// Expected: auth:error
```

### Test Ping/Pong
```javascript
socket.emit('ping');
// Expected: pong event with timestamp

// Verify timestamp
socket.on('pong', (data) => {
  const now = Date.now();
  const serverTime = new Date(data.timestamp).getTime();
  const latency = now - serverTime;
  console.log('Latency:', latency, 'ms');
});
```

### Test Multi-Device
```javascript
// Tab 1
const socket1 = io('http://localhost:3000', {
  auth: { token: TOKEN }
});
socket1.emit('auth');

// Tab 2 (same user)
const socket2 = io('http://localhost:3000', {
  auth: { token: TOKEN }
});
socket2.emit('auth');

// Expected: presence:list shows deviceCount: 2
```

### Test Leave
```javascript
socket.emit('leave');
// Expected: leave:success, then disconnect

socket.on('leave:success', (data) => {
  console.log('Left successfully');
});

socket.on('disconnect', () => {
  console.log('Socket closed');
});
```

---

## 📊 Event Flow Diagram

```
Client Connect
      │
      ▼
   connect ────────────────────► connected
      │
      │ emit('auth')
      ▼
   auth ───────────────────────► auth:success
      │                          presence:list
      │                          user:online (broadcast)
      │
      │ emit('ping')
      ▼
   ping ───────────────────────► pong
      │
      │ emit('get:online-users')
      ▼
   get:online-users ───────────► presence:list
      │
      │ emit('leave')
      ▼
   leave ──────────────────────► leave:success
      │                          disconnect
      │                          user:offline (if no devices)
      ▼
   disconnect

Other Users See:
   ► user:online (when you connect)
   ► user:offline (when you fully disconnect)
```

---

## 🔍 Debugging Tips

### Enable Socket.IO Debug Logs
```javascript
localStorage.debug = 'socket.io-client:*';
```

### Monitor All Events
```javascript
socket.onAny((event, ...args) => {
  console.log('Event:', event, 'Data:', args);
});
```

### Check Connection State
```javascript
console.log('Connected:', socket.connected);
console.log('Socket ID:', socket.id);
```

### Inspect Auth Token
```javascript
console.log('Token:', socket.auth.token);
```

---

## 📚 See Also

- [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) - Full implementation details
- [REDIS_SETUP.md](REDIS_SETUP.md) - Redis setup guide
- [Socket.IO Client API](https://socket.io/docs/v4/client-api/)
- [Socket.IO Events](https://socket.io/docs/v4/emitting-events/)
