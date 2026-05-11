# Quick Start Guide - Room & Messaging Features

## Getting Started

### 1. Start Required Services

Make sure MongoDB and Redis are running:

**MongoDB:**
```bash
# Default port: 27017
mongod
```

**Redis:**
```bash
# Default port: 6379
redis-server
```

Or if using Redis with password:
```bash
redis-server --requirepass yourpassword
redis-cli
> AUTH yourpassword
```

### 2. Configure Environment

Create or update `.env` file:
```env
# Database
MONGODB_URI=mongodb://localhost:27017/chatbot

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=            # Leave empty if no password

# JWT
JWT_SECRET=your-secret-key-here
```

### 3. Install Dependencies & Run

```bash
# Install dependencies
npm install

# Run in development mode
npm run start:dev
```

The server will start on `http://localhost:3000`

## Using the Enhanced Client

### Access the Client
Open your browser to: **http://localhost:3000/chat.html**

### Step-by-Step Usage

#### 1. Register/Login
- Click "Register" to create a new account
- Or login with existing credentials
- After login, you'll see the main chat interface

#### 2. Create Your First Room

**Option A: Group Room**
1. In the left panel, enter a room name (e.g., "Team Chat")
2. Select "Group" from the dropdown
3. Leave "User ID to invite" empty for now
4. Click "Create Room"

**Option B: Private Room (1-1 Chat)**
1. Enter a room name (e.g., "Chat with John")
2. Select "Private (1-1)" from the dropdown
3. Enter the User ID of the person you want to chat with
   - To get a user ID, check the browser console after they login
   - Or ask them to share their user ID from profile
4. Click "Create Room"

#### 3. Join a Room
- Click on any room in the room list
- The room will become active (highlighted)
- Messages will load in the center panel
- You can now send messages

#### 4. Send Messages
1. Select an active room
2. Type your message in the input field at the bottom
3. Press Enter or click "Send"
4. Your message appears in the chat

#### 5. See Who's Online
- The right panel shows all online users
- Green dot indicates online status
- Updates in real-time as users connect/disconnect

#### 6. Logout
- Click the "Logout" button in the top-right
- You'll be returned to the login screen

## Testing with Multiple Users

### Method 1: Multiple Browser Windows
1. Open the client in multiple browser windows/tabs
2. Register different users in each window
3. Create rooms and chat between users

### Method 2: Incognito Mode
1. Open regular browser window - login as User A
2. Open incognito window - login as User B
3. User A creates a room and invites User B
4. Both can now chat in real-time

### Getting User IDs for Invites

When you login, your user ID is logged in the browser console:
1. Open browser DevTools (F12)
2. Go to Console tab
3. After login, look for: `Authenticated: { userId: "..." }`
4. Copy the userId value
5. Share with other users to invite them to rooms

## API Testing with Swagger

### Access Swagger UI
Open: **http://localhost:3000/api**

### Testing Endpoints

1. **Authenticate First**
   - Click "Authorize" button (top right)
   - Login via `/auth/login` endpoint
   - Copy the `access_token` from response
   - Click "Authorize" again and paste token
   - Format: `Bearer your-token-here`

2. **Test Room Creation**
   - Try `POST /rooms` endpoint
   - Example body:
   ```json
   {
     "name": "My Test Room",
     "type": "group"
   }
   ```

3. **Test Messaging**
   - First create or get a room ID
   - Use `POST /rooms/{roomId}/messages`
   - Example body:
   ```json
   {
     "content": "Hello from API!",
     "type": "text"
   }
   ```

## WebSocket Testing

### Using Browser Console

After logging in to the client, open DevTools console:

```javascript
// The socket is already connected and stored in `socket` variable

// Create a room
socket.emit('room:create', {
  name: 'Console Room',
  type: 'group'
});

// Listen for room created event
socket.on('room:created', (data) => {
  console.log('Room created:', data);
});

// Send a message (replace roomId with actual room ID)
socket.emit('message:send', {
  roomId: 'your-room-id-here',
  content: 'Message from console!',
  type: 'text'
});

// Listen for new messages
socket.on('message:new', (data) => {
  console.log('New message:', data);
});
```

## Common Features

### Typing Indicators
- Start typing in the message input
- Other users in the room will see "[your-email] is typing..."
- Stops 1 second after you stop typing

### Room Types

**Private Rooms:**
- Exactly 2 members (you + 1 other)
- Cannot add more members
- If a private room exists between two users, it will be reused

**Group Rooms:**
- Multiple members
- Can add/remove members
- Creator has admin privileges

### Message Features

**Current:**
- ✅ Send text messages
- ✅ Real-time delivery
- ✅ Message history
- ✅ Timestamps

**Coming Soon (via API only for now):**
- Edit messages: `PATCH /messages/:id`
- Delete messages: `DELETE /messages/:id`
- Mark as seen: `POST /messages/:id/seen`
- Reply to messages: Include `replyTo` field

## Troubleshooting

### Can't Connect to WebSocket
- Check if server is running on port 3000
- Check browser console for errors
- Verify you're logged in with valid token

### Messages Not Showing
- Make sure you've joined the room
- Check if you're a member of the room
- Refresh the room list

### Can't Create Private Room
- Ensure you're providing exactly 1 user ID
- Verify the user ID is valid
- Check if a private room already exists between you two

### User ID Not Found
- Have the other user login first
- Check the browser console for their userId
- User must be registered in the system

## Advanced Usage

### Finding Your User ID Programmatically

After login, in browser console:
```javascript
// From the currentUser object
console.log('My User ID:', currentUser.userId);
```

### Monitoring All Events

Add this to browser console to see all socket events:
```javascript
const originalOnevent = socket.onevent;
socket.onevent = function(packet) {
  console.log('Socket Event:', packet.data);
  originalOnevent.call(this, packet);
};
```

### Creating Rooms with Multiple Members

```javascript
socket.emit('room:create', {
  name: 'Team Meeting',
  type: 'group',
  memberIds: ['userId1', 'userId2', 'userId3']
});
```

## Next Steps

1. **Explore the API** - Check Swagger docs at `/api`
2. **Test WebSocket Events** - See [ROOM_MESSAGING_FEATURES.md](./ROOM_MESSAGING_FEATURES.md)
3. **Build Your Own Client** - Use the API and WebSocket events
4. **Customize** - Modify the UI in `public/chat.html`

## Need Help?

Check the documentation:
- [ROOM_MESSAGING_FEATURES.md](./ROOM_MESSAGING_FEATURES.md) - Complete feature docs
- [WEBSOCKET_EVENTS.md](./WEBSOCKET_EVENTS.md) - All WebSocket events
- [GETTING_STARTED.md](./GETTING_STARTED.md) - Basic setup guide
- Swagger UI: `http://localhost:3000/api`
