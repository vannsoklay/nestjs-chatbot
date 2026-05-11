# 🚀 Redis & Job Queue Setup Guide

## Phase 1 Enhanced with Redis & BullMQ

This project now includes Redis-based presence management and job queue processing for better scalability and performance.

## 📋 Prerequisites

You need to have these running:
- **Node.js** (v16 or higher)
- **MongoDB** (local or Atlas)
- **Redis** (v6 or higher)

---

## 🔧 Installing Redis

### Windows

**Option 1: Using WSL2 (Recommended)**
```bash
# In WSL2 Ubuntu terminal
sudo apt update
sudo apt install redis-server
sudo service redis-server start
```

**Option 2: Using Memurai (Redis for Windows)**
1. Download from: https://www.memurai.com/
2. Install and start the service

**Option 3: Using Docker**
```bash
docker run -d -p 6379:6379 --name redis-chat redis:latest
```

### macOS
```bash
brew install redis
brew services start redis
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

### Verify Redis is Running
```bash
redis-cli ping
# Should return: PONG
```

### Configure Redis Authentication (Optional)

If you want to secure your Redis instance with a password:

**1. Edit Redis configuration file:**

```bash
# Find your redis.conf file
# Linux/WSL: /etc/redis/redis.conf
# macOS (Homebrew): /usr/local/etc/redis.conf

# Edit the file
sudo nano /etc/redis/redis.conf
```

**2. Set the password:**

Find the line with `# requirepass` and uncomment it, then set your password:
```conf
requirepass your-secure-password-here
```

**3. Restart Redis:**
```bash
# Linux/WSL2
sudo service redis-server restart

# macOS
brew services restart redis

# Docker
docker restart redis-chat
```

**4. Update your `.env` file:**
```env
REDIS_PASSWORD=your-secure-password-here
```

**5. Test authentication:**
```bash
# Without auth (will fail)
redis-cli ping
# Returns: (error) NOAUTH Authentication required.

# With auth
redis-cli -a your-secure-password-here ping
# Returns: PONG

# Or authenticate after connecting
redis-cli
> AUTH your-secure-password-here
OK
> PING
PONG
```

---

## 🌟 New Features

### 1. Redis-Based Presence Management
- **Multi-device support**: Users can connect from multiple devices
- **Persistent online status**: Survives server restarts
- **Fast lookups**: O(1) presence checks
- **Device tracking**: Know how many devices each user has connected

### 2. BullMQ Job Queue
- **Background processing**: Connection/disconnection events processed async
- **Retry logic**: Failed jobs automatically retry
- **Job tracking**: Monitor all presence events
- **Scalability**: Easy to distribute across multiple workers

### 3. Enhanced WebSocket Events
- **`connected`**: Fires on initial connection
- **`auth:success`**: Confirmation of successful authentication
- **`auth:error`**: Authentication failure details
- **`leave`**: Manual disconnect event
- **`leave:success`**: Confirmation of manual leave

---

## 🚀 Running the Application

### 1. Start Redis
```bash
# Check if Redis is running
redis-cli ping

# If not running, start it
# WSL2/Linux:
sudo service redis-server start

# macOS:
brew services start redis

# Docker:
docker start redis-chat
```

### 2. Start MongoDB
```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas (update .env with your connection string)
```

### 3. Configure Environment
Your `.env` should have:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/chatbot
JWT_SECRET=your-secret-key
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
```

**Note:** Leave `REDIS_PASSWORD` empty if your Redis doesn't require authentication.

**If using Redis with password:**
```env
REDIS_PASSWORD=your-secure-redis-password
```

**If Redis is on a different server:**
```env
REDIS_HOST=your-redis-server.com
REDIS_PORT=6379
REDIS_PASSWORD=your-password
```

### 4. Start the Application
```bash
npm run start:dev
```

You should see:
```
🚀 Application is running on: http://localhost:3000
📚 Swagger docs available at: http://localhost:3000/api
```

---

## 🎨 Using the Enhanced Client

### Access the Client
Open your browser to: **http://localhost:3000**

### Features

1. **Real-time Connection Status**
   - Green badge: Connected
   - Red badge: Disconnected
   - Animated pulse effect

2. **Live Statistics**
   - Online users count
   - Total connections made

3. **User List**
   - Avatar with initials
   - Online indicator
   - Device count (multi-device support)
   - Connection time
   - Auto-updates when users join/leave

4. **Activity Log**
   - All events with timestamps
   - Color-coded by type (success/error/warning/info)
   - Auto-scrolls to latest

5. **Controls**
   - **Connect**: Establish WebSocket connection
   - **Disconnect**: Close WebSocket connection
   - **Ping**: Test connection alive
   - **Leave**: Gracefully disconnect with notification

---

## 🔍 Testing Multi-Device Support

Open the client in **multiple browser tabs or windows**:

1. **Register/Login** in Tab 1 with `user1@example.com`
2. **Connect WebSocket** in Tab 1
3. **Open Tab 2** → Login with same credentials → Connect
4. **Check User List**: You'll see "2 devices" for your user
5. **Disconnect Tab 1**: User remains online (1 device)
6. **Disconnect Tab 2**: User goes offline

---

## 📊 Monitoring Redis

**Note:** If Redis requires authentication, add `-a your-password` to all redis-cli commands, or set the password in environment:
```bash
export REDISCLI_AUTH="your-password"
```

### View Online Users
```bash
redis-cli -a your-password HGETALL presence:online
# Or if password is in env:
redis-cli HGETALL presence:online
```

### Check User's Devices
```bash
redis-cli -a your-password SMEMBERS presence:user:USER_ID_HERE
```

### Monitor Real-time Events
```bash
redis-cli -a your-password MONITOR
```

### View Job Queue
```bash
redis-cli -a your-password KEYS "bull:presence:*"
```

---

## 🔧 Architecture Overview

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │ WebSocket
       ▼
┌─────────────────────┐
│  NestJS Server      │
│  ┌───────────────┐  │
│  │ ChatGateway   │  │
│  └───────┬───────┘  │
│          │          │
│  ┌───────▼───────┐  │
│  │ PresenceServ  │  │
│  └───┬───────┬───┘  │
│      │       │      │
└──────┼───────┼──────┘
       │       │
   ┌───▼──┐ ┌──▼──────┐
   │Redis │ │ BullMQ  │
   │      │ │ Queue   │
   └──────┘ └────┬────┘
                 │
          ┌──────▼──────┐
          │  Processor  │
          │  (Workers)  │
          └─────────────┘
```

### Flow:
1. **User connects** → Gateway authenticates via JWT
2. **Gateway** → Calls PresenceService.setUserOnline()
3. **PresenceService** → Stores in Redis + Queues job
4. **BullMQ** → Processes job in background
5. **Gateway** → Broadcasts to all clients
6. **MongoDB** → Updates user status

---

## 🐛 Troubleshooting

### Redis Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solution:**
```bash
# Check if Redis is running
redis-cli ping

# Start Redis
sudo service redis-server start  # Linux/WSL2
brew services start redis         # macOS
docker start redis-chat          # Docker
```

### BullMQ Job Errors
Check Redis connection and ensure port 6379 is open.

### WebSocket Connection Fails
1. Check if port 3000 is available
2. Verify JWT token is being sent
3. Check browser console for errors

### User Stays Online After Disconnect
- Normal behavior if user has multiple devices
- Check device count in user list
- User goes offline only when ALL devices disconnect

---

## 🎯 API Endpoints (Same as before)

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/profile` (Protected)
- `GET /users/online` (Protected)
- `GET /users/:id` (Protected)

**Swagger Docs:** http://localhost:3000/api

---

## 📦 What Was Added

### New Packages
- `@nestjs/bullmq` - Job queue integration
- `bullmq` - Job queue library
- `ioredis` - Redis client
- `@nestjs/serve-static` - Static file serving

### New Files
- `src/redis/redis.module.ts` - Redis connection
- `src/presence/presence.processor.ts` - Job processor
- `public/index.html` - Enhanced client UI

### Updated Files
- `src/presence/presence.service.ts` - Now uses Redis
- `src/presence/presence.module.ts` - BullMQ integration
- `src/chat/chat.gateway.ts` - Better event handling
- `src/app.module.ts` - Added Redis & ServeStatic
- `.env` - Added Redis config

---

## 🚀 Next Steps

Now that you have Redis and job queue working, you can:

1. **Scale horizontally**: Run multiple server instances
2. **Add message queue**: Store and deliver messages
3. **Implement message read/unread**: Using Redis sets
4. **Add typing indicators**: Using Redis pub/sub
5. **Create chat rooms**: Redis-based room management

---

## 📚 Learn More

- [BullMQ Documentation](https://docs.bullmq.io/)
- [ioredis Documentation](https://github.com/redis/ioredis)
- [Redis Commands](https://redis.io/commands/)
- [Socket.IO Events](https://socket.io/docs/v4/emitting-events/)
