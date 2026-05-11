# Room and Messaging Features Documentation

## Overview
This document describes the newly implemented room and messaging features for the chat application.

## Features Implemented

### 1. User Authentication & Profile
- ✅ **Logout Endpoint**: `POST /auth/logout`
  - Allows users to logout (JWT is stateless, so just client-side cleanup)
  - Returns success message with userId
  
- ✅ **Profile Integration**: Users can see their email in the UI header

### 2. Room Management

#### Room Types
- **Private (1-1)**: Direct messaging between two users
- **Group**: Multi-user chat rooms

#### API Endpoints
- `POST /rooms` - Create a new room
- `GET /rooms` - Get all rooms for current user
- `GET /rooms/:id` - Get room details
- `POST /rooms/:id/members/:userId` - Add member to room
- `DELETE /rooms/:id/members/:userId` - Remove member or leave room

#### WebSocket Events

**Client to Server:**
- `room:create` - Create a new room
  ```javascript
  socket.emit('room:create', {
    name: 'My Room',
    type: 'group', // or 'private'
    memberIds: ['userId1', 'userId2']
  });
  ```

- `room:join` - Join an existing room
  ```javascript
  socket.emit('room:join', { roomId: '...' });
  ```

- `room:leave` - Leave a room
  ```javascript
  socket.emit('room:leave', { roomId: '...' });
  ```

**Server to Client:**
- `room:created` - Room was successfully created
- `room:joined` - Successfully joined a room
- `room:left` - Successfully left a room
- `room:invite:{userId}` - User was invited to a room
- `room:user-joined` - Another user joined the room
- `room:user-left` - Another user left the room
- `room:error` - Error occurred with room operation

### 3. Messaging System

#### Message Types
- `TEXT` - Plain text messages
- `IMAGE` - Image messages (future: base64 or URL)
- `FILE` - File attachments (future)
- `AUDIO` - Voice messages (future)
- `VIDEO` - Video messages (future)

#### Message Status
- `SENT` - Message sent to server
- `DELIVERED` - Message delivered to recipient
- `SEEN` - Message viewed by recipient

#### Message Features
- ✅ Send text messages
- ✅ Edit own messages
- ✅ Delete own messages
- ✅ Reply to messages (threading)
- ✅ Mark messages as seen
- ✅ Typing indicators
- ✅ Message history pagination

#### API Endpoints

**Messages in Room:**
- `POST /rooms/:roomId/messages` - Send a message
  ```json
  {
    "content": "Hello, world!",
    "type": "text",
    "replyTo": "messageId" // optional
  }
  ```

- `GET /rooms/:roomId/messages?limit=50&before=messageId` - Get messages
  - `limit`: Number of messages to retrieve (default: 50)
  - `before`: Get messages before this message ID (pagination)

- `POST /rooms/:roomId/messages/mark-seen` - Mark all messages in room as seen

**Message Actions:**
- `PATCH /messages/:id` - Edit a message
  ```json
  {
    "content": "Updated content"
  }
  ```

- `DELETE /messages/:id` - Delete a message (soft delete)
- `POST /messages/:id/seen` - Mark a specific message as seen

#### WebSocket Events

**Client to Server:**
- `message:send` - Send a message
  ```javascript
  socket.emit('message:send', {
    roomId: '...',
    content: 'Hello!',
    type: 'text',
    replyTo: 'messageId' // optional
  });
  ```

- `message:edit` - Edit a message
  ```javascript
  socket.emit('message:edit', {
    messageId: '...',
    content: 'Updated message',
    roomId: '...'
  });
  ```

- `message:delete` - Delete a message
  ```javascript
  socket.emit('message:delete', {
    messageId: '...',
    roomId: '...'
  });
  ```

- `message:seen` - Mark message as seen
  ```javascript
  socket.emit('message:seen', {
    messageId: '...',
    roomId: '...'
  });
  ```

- `typing:start` - User started typing
  ```javascript
  socket.emit('typing:start', { roomId: '...' });
  ```

- `typing:stop` - User stopped typing
  ```javascript
  socket.emit('typing:stop', { roomId: '...' });
  ```

**Server to Client:**
- `message:new` - New message in room
- `message:sent` - Your message was sent successfully
- `message:edited` - A message was edited
- `message:deleted` - A message was deleted
- `message:edit-success` - Your edit was successful
- `message:delete-success` - Your delete was successful
- `message:seen-by` - Someone marked a message as seen
- `user:typing` - User started typing
- `user:stopped-typing` - User stopped typing
- `message:error` - Error with message operation

## Database Schemas

### Room Schema
```typescript
{
  name: string;              // Room name
  type: 'private' | 'group'; // Room type
  members: ObjectId[];       // Array of user IDs
  createdBy: ObjectId;       // Creator user ID
  isActive: boolean;         // Is room active
  lastMessage: ObjectId;     // Last message reference
  lastActivity: Date;        // Last activity timestamp
  createdAt: Date;
  updatedAt: Date;
}
```

### Message Schema
```typescript
{
  roomId: ObjectId;              // Room reference
  senderId: ObjectId;            // Sender user ID
  type: MessageType;             // TEXT, IMAGE, FILE, etc.
  content: string;               // Message content
  status: MessageStatus;         // SENT, DELIVERED, SEEN
  seenBy: ObjectId[];           // Users who saw the message
  replyTo: ObjectId;            // Message being replied to
  isEdited: boolean;            // Was message edited
  isDeleted: boolean;           // Was message deleted
  deletedAt: Date;              // When was it deleted
  createdAt: Date;
  updatedAt: Date;
}
```

## Client UI Features

### New Enhanced Client (`/chat.html`)
- ✅ **Authentication**
  - Login/Register forms
  - JWT token management
  - Profile display in header
  - Logout button

- ✅ **Room Management**
  - Create new rooms (private or group)
  - Invite users to rooms
  - Room list with active indicator
  - Join/leave rooms

- ✅ **Messaging**
  - Real-time message display
  - Send text messages
  - Message timestamps
  - Own vs other message styling
  - Typing indicators
  - Message history scrolling

- ✅ **Online Users**
  - List of currently online users
  - Real-time presence updates
  - Online status indicators

- ✅ **Responsive Design**
  - Desktop: 3-column layout (rooms, chat, users)
  - Tablet: 2-column layout (rooms, chat)
  - Mobile: Single column (chat focused)

## Usage Examples

### Creating a Private Chat
```javascript
// Create a private room with another user
socket.emit('room:create', {
  name: 'Chat with John',
  type: 'private',
  memberIds: ['johnUserId']
});
```

### Creating a Group Chat
```javascript
// Create a group room
socket.emit('room:create', {
  name: 'Team Discussion',
  type: 'group',
  memberIds: ['userId1', 'userId2', 'userId3']
});
```

### Sending a Message
```javascript
// Send a text message
socket.emit('message:send', {
  roomId: 'roomId',
  content: 'Hello everyone!',
  type: 'text'
});
```

### Replying to a Message
```javascript
// Reply to a specific message
socket.emit('message:send', {
  roomId: 'roomId',
  content: 'I agree!',
  type: 'text',
  replyTo: 'originalMessageId'
});
```

## Security Features

- ✅ All HTTP endpoints protected with JWT authentication
- ✅ All WebSocket events require authentication via WsJwtGuard
- ✅ Users can only edit/delete their own messages
- ✅ Room membership verified before message operations
- ✅ Only room creator can remove other members
- ✅ Private rooms automatically prevent duplicate creation

## Next Steps / Future Enhancements

1. **File Uploads**
   - Support image uploads
   - Support file attachments
   - Voice/video messages

2. **Advanced Features**
   - Message reactions (emojis)
   - Message search
   - @mentions
   - Message notifications
   - Unread message counts
   - Read receipts

3. **Room Features**
   - Room settings (name, avatar, description)
   - Admin/moderator roles
   - Room permissions
   - Pinned messages
   - Room invitations via link

4. **Performance**
   - Message pagination optimization
   - Virtual scrolling for large chat histories
   - Message caching
   - Lazy loading of rooms

## Testing

### Start the Server
```bash
npm run start:dev
```

### Access the Client
1. Open browser to `http://localhost:3000/chat.html`
2. Register a new account or login
3. Create a room or join existing room
4. Start chatting!

### Test Multiple Users
1. Open multiple browser tabs/windows
2. Register different users in each
3. Create a group room from one user
4. Invite other users
5. Send messages and observe real-time updates

## API Documentation

All endpoints are documented in Swagger:
- URL: `http://localhost:3000/api`
- Interactive API testing available
- Full schema documentation
