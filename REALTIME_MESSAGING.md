# Real-Time Messaging Module

## Overview
This document describes the real-time messaging module implementation with comprehensive unread count tracking, message delivery status, and WebSocket-based real-time updates.

## Features

### 1. Unread Message Tracking
- **Per-Room Unread Counts**: Track unread message counts for each user in each room
- **Total Unread Count**: Get the total number of unread messages across all rooms
- **Automatic Increment**: Unread counts automatically increment when new messages are received
- **Automatic Reset**: Unread counts reset to zero when messages are marked as seen

### 2. Message Status Tracking
Messages support three status levels:
- **SENT**: Message has been sent to the server
- **DELIVERED**: Message has been delivered to recipient(s)
- **SEEN**: Message has been read by recipient(s)

### 3. Real-Time Updates
- **Live Unread Count Updates**: Clients receive immediate updates when unread counts change
- **Message Delivery Notifications**: Real-time notifications when messages are delivered
- **Read Receipts**: Know when messages have been seen by recipients
- **Typing Indicators**: See when other users are typing (existing feature)

## Database Schema

### UnreadCount Schema
Located in `src/messages/schemas/unread-count.schema.ts`

```typescript
{
  userId: ObjectId,           // User who has unread messages
  roomId: ObjectId,           // Room with unread messages
  count: number,              // Number of unread messages
  lastReadMessageId: ObjectId, // ID of last read message
  lastReadAt: Date,           // Timestamp of last read action
}
```

**Indexes:**
- Compound unique index on `(userId, roomId)` for fast lookups

## REST API Endpoints

### Get Unread Count for Specific Room
```
GET /rooms/:roomId/messages/unread
Authorization: Bearer <token>

Response:
{
  "roomId": "room123",
  "count": 5
}
```

### Get Unread Messages List
```
GET /rooms/:roomId/messages/unread-messages
Authorization: Bearer <token>

Response: [
  {
    "_id": "msg123",
    "content": "Hello",
    "senderId": { "email": "user@example.com" },
    "createdAt": "2024-01-01T12:00:00Z",
    ...
  }
]
```

### Get Total Unread Count
```
GET /messages/unread/total
Authorization: Bearer <token>

Response:
{
  "total": 15
}
```

### Get Unread Counts by Room
```
GET /messages/unread/by-room
Authorization: Bearer <token>

Response:
{
  "counts": {
    "room123": 5,
    "room456": 10
  }
}
```

### Get Pending Messages
```
GET /messages/pending
Authorization: Bearer <token>

Response: [
  {
    "_id": "msg789",
    "roomId": "room123",
    "content": "Pending message",
    "status": "SENT",
    ...
  }
]
```

### Mark Room as Seen
```
POST /rooms/:roomId/messages/mark-seen
Authorization: Bearer <token>

Response:
{
  "success": true
}
```

## WebSocket Events

### Client → Server Events

#### Send Message
```javascript
socket.emit('message:send', {
  roomId: 'room123',
  content: 'Hello world',
  type: 'text',        // optional: text, image, file, audio, video
  replyTo: 'msg456'    // optional: reply to message ID
});
```

#### Mark Message as Seen
```javascript
socket.emit('message:seen', {
  messageId: 'msg123',
  roomId: 'room123'
});
```

#### Mark Entire Room as Seen
```javascript
socket.emit('room:mark-seen', {
  roomId: 'room123'
});
```

#### Get Unread Counts
```javascript
// Get unread count for specific room
socket.emit('unread:get', { 
  roomId: 'room123' 
}, (response) => {
  console.log(response); // { success: true, roomId: 'room123', count: 5 }
});

// Get all unread counts
socket.emit('unread:get', {}, (response) => {
  console.log(response); 
  // { 
  //   success: true, 
  //   counts: { 'room123': 5, 'room456': 3 }, 
  //   total: 8 
  // }
});
```

### Server → Client Events

#### New Message Received
```javascript
socket.on('message:new', (data) => {
  console.log(data);
  // {
  //   message: {
  //     _id: 'msg123',
  //     content: 'Hello',
  //     sender: { userId: 'user123', email: 'user@example.com' },
  //     ...
  //   }
  // }
});
```

#### Unread Count Updated
```javascript
socket.on('unread:updated', (data) => {
  console.log(data);
  // {
  //   roomId: 'room123',
  //   count: 5
  // }
});
```

#### Room Seen by User
```javascript
socket.on('room:seen-by', (data) => {
  console.log(data);
  // {
  //   roomId: 'room123',
  //   userId: 'user123'
  // }
});
```

#### Message Seen by User
```javascript
socket.on('message:seen-by', (data) => {
  console.log(data);
  // {
  //   messageId: 'msg123',
  //   userId: 'user123'
  // }
});
```

## Service Methods

### MessagesService Methods

#### Unread Count Management
```typescript
// Get unread count for a room
getUnreadCount(roomId: string, userId: string): Promise<number>

// Get total unread count for user
getTotalUnreadCount(userId: string): Promise<number>

// Get unread counts for all rooms
getUnreadCountsByUser(userId: string): Promise<Record<string, number>>

// Increment unread count
incrementUnreadCount(roomId: string, userId: string, messageId: string): Promise<void>

// Reset unread count to zero
resetUnreadCount(roomId: string, userId: string): Promise<void>
```

#### Message Queries
```typescript
// Get unread messages in a room
getUnreadMessages(roomId: string, userId: string): Promise<MessageDocument[]>

// Get pending (undelivered) messages
getPendingMessages(userId: string): Promise<MessageDocument[]>

// Get message by ID with full details
getMessageById(messageId: string): Promise<MessageDocument>

// Check if user has unread messages in room
hasUnreadMessages(roomId: string, userId: string): Promise<boolean>
```

#### Message Status Updates
```typescript
// Mark message as delivered to user
markAsDeliveredToUser(messageId: string, userId: string): Promise<void>

// Bulk mark messages as delivered
bulkMarkAsDelivered(messageIds: string[]): Promise<void>

// Mark message as seen
markAsSeen(messageId: string, userId: string): Promise<MessageDocument>

// Mark all messages in room as seen
markRoomMessagesAsSeen(roomId: string, userId: string): Promise<void>
```

## Message Flow Example

### Sending a Message

1. **User A sends message to Room**
   ```javascript
   socket.emit('message:send', {
     roomId: 'room123',
     content: 'Hello everyone!'
   });
   ```

2. **Server processes message**
   - Saves message to database with status `SENT`
   - Updates room's last message
   - Increments unread count for all room members except sender
   - Returns success to sender

3. **Server broadcasts to room**
   - Emits `message:new` event to all users in the room
   - Emits `unread:updated` event to each room member (except sender) with their new unread count

4. **User B receives message**
   - Receives `message:new` event with message data
   - Receives `unread:updated` event with count: 1
   - UI updates to show new message and badge with count

### Marking Messages as Seen

1. **User B opens the room**
   ```javascript
   socket.emit('room:mark-seen', {
     roomId: 'room123'
   });
   ```

2. **Server processes**
   - Updates all unread messages in room to include User B in `seenBy` array
   - Updates message statuses to `SEEN`
   - Resets unread count for User B in this room

3. **Server broadcasts**
   - Emits `room:seen-by` to all room members
   - Emits `unread:updated` to User B with count: 0

4. **User A receives notification**
   - Sees that User B has read the messages (read receipt)
   - Can update UI to show checkmarks/read indicators

## Integration with Chat Client

### Display Unread Badge
```javascript
// Subscribe to unread count updates
socket.on('unread:updated', ({ roomId, count }) => {
  updateRoomBadge(roomId, count);
});

// Get initial unread counts on connect
socket.emit('unread:get', {}, (response) => {
  Object.entries(response.counts).forEach(([roomId, count]) => {
    updateRoomBadge(roomId, count);
  });
  updateTotalBadge(response.total);
});
```

### Auto-mark as Seen
```javascript
// When user opens a room, mark all messages as seen
function openRoom(roomId) {
  socket.emit('room:mark-seen', { roomId });
  
  // UI will receive unread:updated with count: 0
}
```

### Show Read Receipts
```javascript
// Listen for seen events
socket.on('message:seen-by', ({ messageId, userId }) => {
  // Update message UI to show it has been seen
  markMessageAsSeen(messageId, userId);
});
```

## Performance Optimizations

1. **Compound Indexes**: The UnreadCount collection has a compound unique index on `(userId, roomId)` for fast lookups and updates

2. **Bulk Updates**: When marking room as seen, all messages are updated in a single query

3. **Aggregation Pipeline**: Total unread count uses MongoDB aggregation for efficient counting across all rooms

4. **Conditional Increments**: Unread counts only increment for room members who are not the sender

5. **Upsert Operations**: UnreadCount updates use `upsert: true` to create or update in a single operation

## Error Handling

All WebSocket event handlers include try-catch blocks and emit error events on failure:

```javascript
socket.on('message:error', ({ message, error }) => {
  console.error(message, error);
  // Show error notification to user
});
```

HTTP endpoints return appropriate error status codes:
- `403 Forbidden`: User is not a member of the room
- `404 Not Found`: Message or room not found
- `401 Unauthorized`: Invalid or missing authentication

## Testing

### Manual Testing with Socket.IO Client

```javascript
const io = require('socket.io-client');

// Connect and authenticate
const socket = io('http://localhost:3000', {
  extraHeaders: { Authorization: 'Bearer YOUR_JWT_TOKEN' }
});

socket.on('connect', () => {
  console.log('Connected');
  
  // Authenticate
  socket.emit('auth');
});

socket.on('auth:success', () => {
  console.log('Authenticated');
  
  // Send a message
  socket.emit('message:send', {
    roomId: 'ROOM_ID',
    content: 'Test message'
  });
});

// Listen for updates
socket.on('unread:updated', (data) => {
  console.log('Unread count updated:', data);
});
```

## Future Enhancements

Potential improvements for the real-time messaging module:

1. **Message Reactions**: Emoji reactions to messages
2. **Message Search**: Full-text search across messages
3. **Message Threading**: Reply threads to organize conversations
4. **Voice Messages**: Support for audio message type
5. **Message Forwarding**: Forward messages to other rooms
6. **Message Pinning**: Pin important messages in rooms
7. **Delivery Receipts**: Track when messages are delivered (currently only tracks seen)
8. **Push Notifications**: Send push notifications for offline users
9. **Message Encryption**: End-to-end encryption for private rooms
10. **Media Previews**: Generate thumbnails for images and videos

## Related Documentation

- [Room and Messaging Features](./ROOM_MESSAGING_FEATURES.md)
- [WebSocket Authentication](./src/chat/README.md)
- [API Documentation](http://localhost:3000/api) - Swagger UI
