# Client-Side Integration Guide

Complete API reference for integrating the chat application into your client application.

## Table of Contents

- [Authentication](#authentication)
- [Rooms](#rooms)
- [Participants](#participants)
- [Messages](#messages)
- [Response Format](#response-format)
- [WebSocket Events](#websocket-events)

---

## Base URL

```
http://localhost:3000
```

---

## Response Format

All HTTP API endpoints follow this standardized format:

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

---

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

### 1. Register User

**Endpoint:** `POST /auth/register`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (201):**
```json
{
  "status": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "65abc123def456...",
      "name": "John Doe",
      "username": "johndoe",
      "email": "john@example.com"
    }
  },
  "message": "User registered successfully"
}
```

**Error (409 - Email exists):**
```json
{
  "status": false,
  "message": "Email already exists"
}
```

**Error (400 - Validation):**
```json
{
  "status": false,
  "message": "name should not be empty, email must be an email, password must be longer than or equal to 6 characters"
}
```

---

### 2. Login

**Endpoint:** `POST /auth/login`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "status": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "65abc123def456...",
      "name": "John Doe",
      "username": "johndoe",
      "email": "john@example.com",
      "isOnline": false,
      "lastSeen": "2026-02-08T10:30:00.000Z"
    }
  },
  "message": "Login successful"
}
```

**Error (401):**
```json
{
  "status": false,
  "message": "Invalid credentials"
}
```

---

### 3. Get Profile

**Endpoint:** `GET /auth/profile`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "_id": "65abc123def456...",
    "name": "John Doe",
    "username": "johndoe",
    "email": "john@example.com",
    "isOnline": true,
    "lastSeen": "2026-02-08T10:30:00.000Z",
    "createdAt": "2026-02-01T09:00:00.000Z"
  },
  "message": "Profile retrieved successfully"
}
```

---

### 4. Logout

**Endpoint:** `POST /auth/logout`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "message": "Logout successful",
    "userId": "65abc123def456..."
  },
  "message": "Logout successful"
}
```

---

## Rooms

### 1. Create Room

**Endpoint:** `POST /rooms`

**Headers:** `Authorization: Bearer TOKEN`

**Request Body:**
```json
{
  "name": "General Chat",
  "type": "GROUP",
  "memberIds": ["65user456...", "65user789..."]
}
```

**Note:** For `type: "PRIVATE"`, only 1 memberId is allowed (the other participant).

**Response (201):**
```json
{
  "status": true,
  "data": {
    "_id": "65room123...",
    "name": "General Chat",
    "type": "GROUP",
    "members": [
      "65currentUser...",
      "65user456...",
      "65user789..."
    ],
    "createdBy": "65currentUser...",
    "isActive": true,
    "lastActivity": "2026-02-08T10:00:00.000Z",
    "createdAt": "2026-02-08T10:00:00.000Z"
  },
  "message": "Success"
}
```

---

### 2. Get Rooms (Simple)

**Endpoint:** `GET /rooms`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": [
    {
      "_id": "65room123...",
      "name": "General Chat",
      "type": "GROUP",
      "isActive": true,
      "lastActivity": "2026-02-08T10:30:00.000Z",
      "members": [
        {
          "_id": "65user1...",
          "name": "John Doe",
          "username": "johndoe",
          "email": "john@example.com"
        }
      ],
      "createdBy": {
        "_id": "65user1...",
        "name": "Admin User",
        "username": "admin",
        "email": "admin@example.com"
      },
      "lastMessage": {
        "_id": "65msg456...",
        "content": "Hello everyone!",
        "sender": {
          "_id": "65user2...",
          "name": "Jane Doe",
          "username": "janedoe",
          "email": "jane@example.com"
        },
        "type": "TEXT",
        "status": "DELIVERED",
        "createdAt": "2026-02-08T10:30:00.000Z"
      }
    }
  ],
  "message": "Rooms retrieved successfully"
}
```

---

### 3. Get Enhanced Rooms (Recommended)

**Endpoint:** `GET /rooms/enhanced`

**Headers:** `Authorization: Bearer TOKEN`

**Description:** Returns rooms with participant-specific information including unread counts, last seen status, and more.

**Response (200):**
```json
{
  "status": true,
  "data": [
    {
      "_id": "65room123...",
      "name": "General Chat",
      "type": "GROUP",
      "isActive": true,
      "lastActivity": "2026-02-08T10:30:00.000Z",
      "createdBy": {
        "_id": "65user1...",
        "name": "Admin User",
        "username": "admin",
        "email": "admin@example.com"
      },
      "lastMessage": {
        "_id": "65msg456...",
        "content": "Hello everyone!",
        "sender": {
          "_id": "65user2...",
          "name": "Jane Doe",
          "username": "janedoe",
          "email": "jane@example.com"
        },
        "type": "TEXT",
        "createdAt": "2026-02-08T10:30:00.000Z"
      },
      "participantInfo": {
        "role": "MEMBER",
        "joinedAt": "2026-02-01T10:00:00.000Z",
        "lastSeenMessageId": "65msg123...",
        "lastSeenAt": "2026-02-08T09:30:00.000Z",
        "isMuted": false,
        "unreadCount": 3
      },
      "participants": [
        {
          "userId": "65user1...",
          "name": "Admin User",
          "username": "admin",
          "email": "admin@example.com",
          "isOnline": true,
          "role": "ADMIN",
          "joinedAt": "2026-02-01T09:00:00.000Z"
        },
        {
          "userId": "65user2...",
          "name": "Jane Doe",
          "username": "janedoe",
          "email": "jane@example.com",
          "isOnline": false,
          "role": "MEMBER",
          "joinedAt": "2026-02-01T10:00:00.000Z"
        }
      ],
      "lastMessageUnseenBy": [
        {
          "userId": "65user3...",
          "name": "Bob Smith",
          "username": "bobsmith"
        }
      ],
      "hasUnseenMessages": true
    }
  ],
  "message": "Rooms with participant info retrieved successfully"
}
```

**Key Fields:**
- `participantInfo.unreadCount` - Number of unread messages for current user
- `participantInfo.isMuted` - Whether current user muted this room
- `participantInfo.lastSeenMessageId` - Last message current user saw
- `lastMessageUnseenBy` - Array of participants who haven't seen the last message
- `hasUnseenMessages` - Boolean (true if unreadCount > 0)

---

### 4. Get Room Details

**Endpoint:** `GET /rooms/:id`

**Headers:** `Authorization: Bearer TOKEN`

**Note:** This endpoint only retrieves room information. Messages are automatically marked as seen when you fetch them using `GET /rooms/:roomId/messages`.

**Response (200):**
```json
{
  "status": true,
  "data": {
    "_id": "65room123...",
    "name": "General Chat",
    "type": "GROUP",
    "members": [...],
    "createdBy": {...},
    "lastMessage": {...},
    "isActive": true,
    "createdAt": "2026-02-08T10:00:00.000Z"
  },
  "message": "Room details retrieved successfully"
}
```

---

### 5. Get Room Participants

**Endpoint:** `GET /rooms/:roomId/participants`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": [
    {
      "userId": {
        "_id": "65user1...",
        "name": "John Doe",
        "username": "johndoe",
        "email": "john@example.com",
        "isOnline": true,
        "lastSeen": "2026-02-08T10:30:00.000Z"
      },
      "role": "ADMIN",
      "joinedAt": "2026-02-01T10:00:00.000Z",
      "lastSeenMessageId": "65msg123...",
      "lastSeenAt": "2026-02-08T09:30:00.000Z",
      "isMuted": false,
      "unreadCount": 0,
      "isActive": true
    }
  ],
  "message": "Room participants retrieved successfully"
}
```

---

### 6. Mark Message as Seen (Room Level)

**Endpoint:** `PATCH /rooms/:roomId/mark-seen/:messageId`

**Headers:** `Authorization: Bearer TOKEN`

**Description:** Updates your last seen message and resets unread count.

**Note:** Messages are automatically marked as seen when you fetch them using `GET /rooms/:roomId/messages`. You typically only need this endpoint if you want to manually mark all messages as seen without fetching them.

**Response (200):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "userId": "65user1...",
    "lastSeenMessageId": "65msg456...",
    "lastSeenAt": "2026-02-08T10:35:00.000Z",
    "unreadCount": 0
  },
  "message": "Message marked as seen"
}
```

---

### 7. Toggle Room Mute

**Endpoint:** `PATCH /rooms/:roomId/toggle-mute`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "isMuted": true
  },
  "message": "Room mute status toggled"
}
```

---

### 8. Add Member to Room

**Endpoint:** `POST /rooms/:id/members/:userId`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "_id": "65room123...",
    "members": [...]
  },
  "message": "Success"
}
```

---

### 9. Remove Member from Room

**Endpoint:** `DELETE /rooms/:id/members/:userId`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "message": "Member removed successfully"
  },
  "message": "Success"
}
```

---

## Participants

### 1. Get All Participants in Room

**Endpoint:** `GET /rooms/:roomId/participants`

**Headers:** `Authorization: Bearer TOKEN`

**Response:** See [Get Room Participants](#5-get-room-participants) above.

---

### 2. Add Participant to Room

**Endpoint:** `POST /rooms/:roomId/participants/:userId`

**Headers:** `Authorization: Bearer TOKEN`

**Response (201):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "userId": "65user456...",
    "role": "MEMBER",
    "joinedAt": "2026-02-08T10:30:00.000Z",
    "isActive": true,
    "unreadCount": 0
  },
  "message": "Participant added successfully"
}
```

---

### 3. Remove Participant from Room

**Endpoint:** `DELETE /rooms/:roomId/participants/:userId`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "userId": "65user456...",
    "isActive": false,
    "leftAt": "2026-02-08T10:35:00.000Z"
  },
  "message": "Participant removed successfully"
}
```

---

### 4. Mark Message as Seen (Participant Level)

**Endpoint:** `PATCH /rooms/:roomId/participants/mark-seen/:messageId`

**Headers:** `Authorization: Bearer TOKEN`

**Description:** Same as room-level mark seen, resets unread count for current user.

**Note:** Messages are automatically marked as seen when you fetch them using `GET /rooms/:roomId/messages`. You typically only need this endpoint if you want to manually mark all messages as seen without fetching them.

**Response (200):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "userId": "65user456...",
    "lastSeenMessageId": "65msg789...",
    "lastSeenAt": "2026-02-08T10:40:00.000Z",
    "unreadCount": 0
  },
  "message": "Message marked as seen"
}
```

---

### 5. Toggle Mute (Participant Level)

**Endpoint:** `PATCH /rooms/:roomId/participants/toggle-mute`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "isMuted": true
  },
  "message": "Mute status toggled"
}
```

---

### 6. Get My Participant Info

**Endpoint:** `GET /rooms/:roomId/participants/my-info`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "userId": {
      "_id": "65user456...",
      "name": "John Doe",
      "username": "johndoe",
      "isOnline": true
    },
    "role": "MEMBER",
    "joinedAt": "2026-02-01T10:00:00.000Z",
    "lastSeenMessageId": "65msg789...",
    "lastSeenAt": "2026-02-08T09:30:00.000Z",
    "isMuted": false,
    "unreadCount": 3
  },
  "message": "Participant info retrieved"
}
```

---

### 7. Promote Participant to Admin

**Endpoint:** `PATCH /rooms/:roomId/participants/:userId/promote`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "userId": "65user456...",
    "role": "ADMIN"
  },
  "message": "Participant promoted to admin"
}
```

---

### 8. Get Unread Count for Room

**Endpoint:** `GET /rooms/:roomId/participants/unread-count`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "unreadCount": 5
  },
  "message": "Unread count retrieved"
}
```

---

### 9. Reset Unread Count

**Endpoint:** `PATCH /rooms/:roomId/participants/reset-unread`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "roomId": "65room123...",
    "unreadCount": 0
  },
  "message": "Unread count reset"
}
```

---

### 10. Get All Unread Counts (Global)

**Endpoint:** `GET /participants/unread-counts`

**Headers:** `Authorization: Bearer TOKEN`

**Description:** Get unread counts across all rooms for current user.

**Response (200):**
```json
{
  "status": true,
  "data": [
    {
      "roomId": "65room123...",
      "unreadCount": 5
    },
    {
      "roomId": "65room456...",
      "unreadCount": 2
    }
  ],
  "message": "All unread counts retrieved"
}
```

---

## Messages

### 1. Send Message

**Endpoint:** `POST /rooms/:roomId/messages`

**Headers:** `Authorization: Bearer TOKEN`

**Request Body:**
```json
{
  "content": "Hello everyone!",
  "type": "TEXT",
  "replyTo": "65msg123..."
}
```

**Message Types:** `TEXT`, `IMAGE`, `FILE`, `AUDIO`, `VIDEO`

**Response (201):**
```json
{
  "status": true,
  "data": {
    "_id": "65msg456...",
    "roomId": "65room123...",
    "sender": {
      "_id": "65user1...",
      "name": "John Doe",
      "username": "johndoe",
      "email": "john@example.com"
    },
    "content": "Hello everyone!",
    "type": "TEXT",
    "status": "SENT",
    "replyTo": {
      "_id": "65msg123...",
      "content": "Previous message",
      "sender": {
        "_id": "65user2...",
        "name": "Jane Doe",
        "username": "janedoe",
        "email": "jane@example.com"
      },
      "createdAt": "2026-02-08T10:25:00.000Z"
    },
    "createdAt": "2026-02-08T10:30:00.000Z",
    "updatedAt": "2026-02-08T10:30:00.000Z"
  },
  "message": "Message sent successfully"
}
```

---

### 2. Get Messages

**Endpoint:** `GET /rooms/:roomId/messages?limit=50&before=65msg456...`

**Headers:** `Authorization: Bearer TOKEN`

**Query Parameters:**
- `limit` (optional) - Number of messages to retrieve (default: 50)
- `before` (optional) - Message ID to get messages before (for pagination)

**Important:** This endpoint automatically marks the fetched messages as seen for the authenticated user. When you call this endpoint:
- All fetched messages are marked as seen
- The user's `lastSeenMessageId` is updated to the latest message
- The user's `unreadCount` is updated accordingly
- A `room:seen-by` WebSocket event is emitted to notify other room members
- An `unread:updated` WebSocket event is emitted with the new unread count

**Response (200):**
```json
{
  "status": true,
  "data": [
    {
      "_id": "65msg456...",
      "roomId": "65room123...",
      "sender": {
        "_id": "65user2...",
        "name": "Jane Doe",
        "username": "janedoe",
        "email": "jane@example.com"
      },
      "content": "Hello!",
      "type": "TEXT",
      "status": "DELIVERED",
      "createdAt": "2026-02-08T10:30:00.000Z"
    },
    {
      "_id": "65msg123...",
      "roomId": "65room123...",
      "sender": {
        "_id": "65user1...",
        "name": "John Doe",
        "username": "johndoe",
        "email": "john@example.com"
      },
      "content": "Hi there",
      "type": "TEXT",
      "status": "SEEN",
      "seenBy": ["65user2...", "65user3..."],
      "createdAt": "2026-02-08T10:25:00.000Z"
    }
  ],
  "message": "Messages retrieved successfully"
}
```

---

### 3. Edit Message

**Endpoint:** `PATCH /messages/:messageId`

**Headers:** `Authorization: Bearer TOKEN`

**Request Body:**
```json
{
  "content": "Updated message content"
}
```

**Response (200):**
```json
{
  "status": true,
  "data": {
    "_id": "65msg456...",
    "content": "Updated message content",
    "isEdited": true,
    "editedAt": "2026-02-08T10:35:00.000Z"
  },
  "message": "Success"
}
```

---

### 4. Delete Message

**Endpoint:** `DELETE /messages/:messageId`

**Headers:** `Authorization: Bearer TOKEN`

**Response (200):**
```json
{
  "status": true,
  "data": {
    "message": "Message deleted successfully"
  },
  "message": "Success"
}
```

---

### 5. Mark Messages as Seen

**Endpoint:** `POST /messages/mark-seen`

**Headers:** `Authorization: Bearer TOKEN`

**Request Body:**
```json
{
  "roomId": "65room123...",
  "messageIds": ["65msg456...", "65msg789..."]
}
```

**Response (200):**
```json
{
  "status": true,
  "data": {
    "markedCount": 2
  },
  "message": "Success"
}
```

---

## WebSocket Events

Connect to WebSocket at: `ws://localhost:3000`

### Client Events (Emit)

#### 1. Join Room
```javascript
socket.emit('joinRoom', {
  roomId: '65room123...',
  userId: '65user456...'
});
```

#### 2. Leave Room
```javascript
socket.emit('leaveRoom', {
  roomId: '65room123...',
  userId: '65user456...'
});
```

#### 3. Typing Started
```javascript
socket.emit('typing', {
  roomId: '65room123...',
  userId: '65user456...',
  userName: 'John Doe'
});
```

#### 4. Typing Stopped
```javascript
socket.emit('stopTyping', {
  roomId: '65room123...',
  userId: '65user456...'
});
```

---

### Server Events (Listen)

#### 1. New Message
```javascript
socket.on('newMessage', (data) => {
  console.log(data);
  /*
  {
    _id: '65msg456...',
    roomId: '65room123...',
    sender: {
      _id: '65user1...',
      name: 'John Doe',
      username: 'johndoe',
      email: 'user@example.com'
    },
    content: 'Hello!',
    type: 'TEXT',
    status: 'SENT',
    replyTo: {
      _id: '65msg123...',
      content: 'Previous message',
      sender: {
        _id: '65user2...',
        name: 'Jane Doe',
        username: 'janedoe',
        email: 'jane@example.com'
      },
      createdAt: '2026-02-08T10:25:00.000Z'
    },
    createdAt: '2026-02-08T10:30:00.000Z'
  }
  */
});
```

#### 2. Message Edited
```javascript
socket.on('message:edited', (data) => {
  console.log(data);
  /*
  {
    message: {
      _id: '65msg456...',
      roomId: '65room123...',
      sender: {
        _id: '65user1...',
        name: 'John Doe',
        username: 'johndoe',
        email: 'john@example.com'
      },
      content: 'Updated content',
      type: 'TEXT',
      status: 'SEEN',
      isEdited: true,
      replyTo: {
        _id: '65msg123...',
        content: 'Original message',
        sender: {
          _id: '65user2...',
          name: 'Jane Doe',
          username: 'janedoe',
          email: 'jane@example.com'
        },
        createdAt: '2026-02-08T10:25:00.000Z'
      },
      createdAt: '2026-02-08T10:30:00.000Z',
      updatedAt: '2026-02-08T10:35:00.000Z'
    }
  }
  */
});
```

#### 3. Message Deleted
```javascript
socket.on('messageDeleted', (data) => {
  console.log(data);
  /*
  {
    messageId: '65msg456...',
    roomId: '65room123...'
  }
  */
});
```

#### 4. User Typing
```javascript
socket.on('userTyping', (data) => {
  console.log(data);
  /*
  {
    roomId: '65room123...',
    userId: '65user456...',
    userName: 'John Doe'
  }
  */
});
```

#### 5. User Stopped Typing
```javascript
socket.on('userStoppedTyping', (data) => {
  console.log(data);
  /*
  {
    roomId: '65room123...',
    userId: '65user456...'
  }
  */
});
```

#### 6. Unread Count Updated
```javascript
socket.on('unread:updated', (data) => {
  console.log(data);
  /*
  {
    roomId: '65room123...',
    userId: '65user456...',
    count: 5
  }
  */
});
```

#### 7. Room Seen By User
```javascript
socket.on('room:seen-by', (data) => {
  console.log(data);
  /*
  {
    roomId: '65room123...',
    userId: '65user456...',
    messageId: '65msg789...'
  }
  */
});
```
This event is emitted when a user marks messages as seen (either by fetching messages or entering room details). The `messageId` indicates the latest message that was seen.

#### 8. Room Created
```javascript
socket.on('roomCreated', (data) => {
  console.log(data);
  /*
  {
    _id: '65room123...',
    name: 'New Room',
    type: 'GROUP',
    members: [...]
  }
  */
});
```

#### 9. User Joined Room
```javascript
socket.on('userJoined', (data) => {
  console.log(data);
  /*
  {
    roomId: '65room123...',
    userId: '65user456...',
    userName: 'John Doe'
  }
  */
});
```

#### 10. User Left Room
```javascript
socket.on('userLeft', (data) => {
  console.log(data);
  /*
  {
    roomId: '65room123...',
    userId: '65user456...',
    userName: 'John Doe'
  }
  */
});
```

---

## Common Usage Patterns

### 1. Chat Room List

```javascript
// Get enhanced room list with unread counts
const response = await fetch('http://localhost:3000/rooms/enhanced', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { data: rooms } = await response.json();

// Display rooms with unread badges
rooms.forEach(room => {
  console.log(`${room.name}: ${room.participantInfo.unreadCount} unread`);
  
  // Show last message
  if (room.lastMessage) {
    console.log(`Last: ${room.lastMessage.content}`);
  }
  
  // Show if user has muted
  if (room.participantInfo.isMuted) {
    console.log('🔇 Muted');
  }
});
```

---

### 2. Get All Unread Counts

```javascript
// Get unread counts across all rooms
const response = await fetch('http://localhost:3000/participants/unread-counts', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { data: unreadCounts } = await response.json();

// Calculate total unread
const totalUnread = unreadCounts.reduce((sum, item) => sum + item.unreadCount, 0);
console.log(`Total unread: ${totalUnread}`);

// Show badge on app icon
updateAppBadge(totalUnread);
```

---

### 3. Send and Display Message

```javascript
// Send message via HTTP
const response = await fetch(`http://localhost:3000/rooms/${roomId}/messages`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    content: 'Hello!',
    type: 'TEXT'
  })
});

const { data: message } = await response.json();

// Listen for real-time message via WebSocket
socket.on('newMessage', (newMessage) => {
  if (newMessage.roomId === currentRoomId) {
    displayMessage(newMessage);
  }
});
```

---

### 4. Mark Messages as Read

**Option 1: Auto-read when entering room (Recommended)**

```javascript
// Simply fetch room details - messages are automatically marked as read
const response = await fetch(`http://localhost:3000/rooms/${roomId}`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { data: room } = await response.json();

// This automatically:
// - Updates lastSeenMessageId to the room's last message
// - Resets unreadCount to 0
// - Updates lastSeenAt timestamp
// No additional API call needed!
```

**Option 2: Manual mark as read**

```javascript
// If you need to mark messages as read without fetching room details
const messages = await getMessages(roomId);
const latestMessage = messages[0];

if (latestMessage) {
  await fetch(`http://localhost:3000/rooms/${roomId}/mark-seen/${latestMessage._id}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
}

// This will:
// - Update lastSeenMessageId
// - Reset unreadCount to 0
// - Update lastSeenAt timestamp
```

**Recommended Flow:**
```javascript
// When user navigates to a room
async function openRoom(roomId) {
  // 1. Get room details (auto marks as read)
  const roomResponse = await fetch(`http://localhost:3000/rooms/${roomId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const { data: room } = await roomResponse.json();
  
  // 2. Get messages
  const messagesResponse = await fetch(`http://localhost:3000/rooms/${roomId}/messages`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const { data: messages } = await messagesResponse.json();
  
  // 3. Join WebSocket room for real-time updates
  socket.emit('joinRoom', { roomId });
  
  // All messages are now marked as read!
}
```

---

### 5. Show Typing Indicator

```javascript
let typingTimeout;

// When user types
messageInput.addEventListener('input', () => {
  // Emit typing event
  socket.emit('typing', {
    roomId: currentRoomId,
    userId: currentUserId,
    userName: currentUserName
  });
  
  // Clear previous timeout
  clearTimeout(typingTimeout);
  
  // Stop typing after 2 seconds of inactivity
  typingTimeout = setTimeout(() => {
    socket.emit('stopTyping', {
      roomId: currentRoomId,
      userId: currentUserId
    });
  }, 2000);
});

// Listen for other users typing
socket.on('userTyping', ({ userName }) => {
  showTypingIndicator(`${userName} is typing...`);
});

socket.on('userStoppedTyping', () => {
  hideTypingIndicator();
});
```

---

### 6. Pagination for Messages

```javascript
let allMessages = [];
let hasMore = true;

async function loadMoreMessages() {
  if (!hasMore) return;
  
  const oldestMessageId = allMessages.length > 0 
    ? allMessages[allMessages.length - 1]._id 
    : undefined;
  
  const url = oldestMessageId
    ? `http://localhost:3000/rooms/${roomId}/messages?limit=50&before=${oldestMessageId}`
    : `http://localhost:3000/rooms/${roomId}/messages?limit=50`;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const { data: messages } = await response.json();
  
  if (messages.length < 50) {
    hasMore = false;
  }
  
  allMessages = [...allMessages, ...messages];
  renderMessages(allMessages);
}
```

---

### 7. Handle Connection Status

```javascript
socket.on('connect', () => {
  console.log('Connected to WebSocket');
  
  // Rejoin all active rooms
  activeRooms.forEach(roomId => {
    socket.emit('joinRoom', {
      roomId,
      userId: currentUserId
    });
  });
});

socket.on('disconnect', () => {
  console.log('Disconnected from WebSocket');
  showOfflineIndicator();
});

socket.on('reconnect', () => {
  console.log('Reconnected to WebSocket');
  hideOfflineIndicator();
});
```

---

## Error Handling

All errors follow the same format:

```javascript
try {
  const response = await fetch(url, options);
  const result = await response.json();
  
  if (!result.status) {
    // Handle error
    console.error(result.message);
    showErrorToast(result.message);
  } else {
    // Handle success
    console.log(result.data);
  }
} catch (error) {
  console.error('Network error:', error);
  showErrorToast('Network error. Please try again.');
}
```

---

## Best Practices

1. **Store JWT Token Securely**
   ```javascript
   // Store in httpOnly cookie (server-side) or secure storage
   localStorage.setItem('authToken', token); // For demo only
   ```

2. **Refresh Room List on Events**
   ```javascript
   socket.on('newMessage', () => {
     refreshRoomList(); // Update last message and unread count
   });
   ```

3. **Debounce Typing Events**
   ```javascript
   // Don't emit on every keystroke
   const debounce = (func, wait) => {
     let timeout;
     return (...args) => {
       clearTimeout(timeout);
       timeout = setTimeout(() => func(...args), wait);
     };
   };
   ```

4. **Handle Reconnection**
   ```javascript
   // Rejoin rooms after reconnection
   socket.on('reconnect', () => {
     joinAllRooms();
   });
   ```

5. **Optimistic UI Updates**
   ```javascript
   // Show message immediately, update with server response
   const tempMessage = createTempMessage(content);
   displayMessage(tempMessage);
   
   sendMessage(content).then(serverMessage => {
     replaceTempMessage(tempMessage.id, serverMessage);
   });
   ```

---

## Rate Limits

No rate limits are currently implemented. Consider implementing client-side throttling for:
- Typing indicators (max 1 per 500ms)
- Message sends (max 10 per minute)
- API calls (general throttling)

---

## Support

For issues or questions, refer to:
- API Documentation: [API_RESPONSE_FORMAT.md](API_RESPONSE_FORMAT.md)
- Participant System: [ROOM_MEMBER_SYSTEM.md](ROOM_MEMBER_SYSTEM.md)
- Testing Guide: [TESTING_RESPONSE_FORMAT.md](TESTING_RESPONSE_FORMAT.md)
