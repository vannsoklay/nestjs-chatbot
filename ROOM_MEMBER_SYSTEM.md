# Room Member System - Enhanced API Documentation

## Overview

The room member system has been enhanced with a separate `RoomMember` collection that tracks member-specific information for each room. This allows for:

1. **Member-specific last seen tracking** - Each member's last read message per room
2. **Unseen message detection** - Know which members haven't seen the last message
3. **Enhanced room list** - Room data enriched with member-specific information
4. **Better member management** - Track roles, join dates, mute status, etc.

## New Architecture

### Collections

#### 1. Room Collection (Existing)
- Stores room metadata
- Still has `members` array for backward compatibility
- References `lastMessage`

#### 2. RoomMember Collection (New)
```typescript
{
  roomId: ObjectId,           // Reference to Room
  userId: ObjectId,           // Reference to User
  role: 'ADMIN' | 'MEMBER',   // Member role
  lastSeenMessageId: ObjectId, // Last message the user saw
  lastSeenAt: Date,           // When they last saw a message
  joinedAt: Date,             // When they joined the room
  isActive: Boolean,          // Whether they're still a member
  isMuted: Boolean,           // Whether they muted the room
  leftAt: Date                // When they left (if applicable)
}
```

## API Endpoints

### 1. Get Simple Room List
**Endpoint:** `GET /rooms`  
**Description:** Get basic room list without member-specific data (original behavior)

```bash
curl -X GET http://localhost:3000/rooms \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "status": true,
  "data": [
    {
      "_id": "65abc123...",
      "name": "General Chat",
      "type": "GROUP",
      "members": [...],
      "lastMessage": {...}
    }
  ],
  "message": "Rooms retrieved successfully"
}
```

### 2. Get Enhanced Room List (Recommended)
**Endpoint:** `GET /rooms/enhanced`  
**Description:** Get rooms with member-specific information

```bash
curl -X GET http://localhost:3000/rooms/enhanced \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "status": true,
  "data": [
    {
      "_id": "65abc123...",
      "name": "General Chat",
      "type": "GROUP",
      "isActive": true,
      "lastActivity": "2026-02-08T10:30:00.000Z",
      "createdBy": {
        "_id": "65user1...",
        "name": "Admin User",
        "username": "admin"
      },
      "lastMessage": {
        "_id": "65msg456...",
        "content": "Hello everyone!",
        "sender": {
          "_id": "65user2...",
          "name": "John Doe",
          "username": "johndoe"
        },
        "createdAt": "2026-02-08T10:30:00.000Z"
      },
      "memberInfo": {
        "role": "MEMBER",
        "joinedAt": "2026-02-01T10:00:00.000Z",
        "lastSeenMessageId": "65msg123...",
        "lastSeenAt": "2026-02-08T09:30:00.000Z",
        "isMuted": false
      },
      "members": [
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
          "name": "John Doe",
          "username": "johndoe",
          "email": "john@example.com",
          "isOnline": false,
          "role": "MEMBER",
          "joinedAt": "2026-02-01T10:00:00.000Z"
        }
      ],
      "lastMessageUnseenBy": [
        {
          "userId": "65user3...",
          "name": "Jane Doe",
          "username": "janedoe"
        }
      ],
      "hasUnseenMessages": true
    }
  ],
  "message": "Rooms with member info retrieved successfully"
}
```

**Key Fields Explained:**
- `memberInfo` - Information specific to the requesting user
  - `lastSeenMessageId` - Last message this user saw
  - `lastSeenAt` - When they last read messages
  - `isMuted` - Whether they muted this room
  - `role` - Their role in the room
- `lastMessageUnseenBy` - Array of members who haven't seen the last message
- `hasUnseenMessages` - Boolean indicating if requesting user has unseen messages

### 3. Mark Message as Seen
**Endpoint:** `PATCH /rooms/:roomId/mark-seen/:messageId`  
**Description:** Update user's last seen message in a room

```bash
curl -X PATCH http://localhost:3000/rooms/65abc123.../mark-seen/65msg456... \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "status": true,
  "data": {
    "roomId": "65abc123...",
    "userId": "65user1...",
    "lastSeenMessageId": "65msg456...",
    "lastSeenAt": "2026-02-08T10:35:00.000Z"
  },
  "message": "Message marked as seen"
}
```

### 4. Get Room Members
**Endpoint:** `GET /rooms/:roomId/members`  
**Description:** Get all active members of a room with their membership details

```bash
curl -X GET http://localhost:3000/rooms/65abc123.../members \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "status": true,
  "data": [
    {
      "userId": {
        "_id": "65user1...",
        "name": "Admin User",
        "username": "admin",
        "email": "admin@example.com",
        "isOnline": true,
        "lastSeen": "2026-02-08T10:30:00.000Z"
      },
      "role": "ADMIN",
      "joinedAt": "2026-02-01T09:00:00.000Z",
      "lastSeenMessageId": "65msg456...",
      "lastSeenAt": "2026-02-08T10:30:00.000Z",
      "isMuted": false,
      "isActive": true
    }
  ],
  "message": "Room members retrieved successfully"
}
```

### 5. Toggle Room Mute
**Endpoint:** `PATCH /rooms/:roomId/toggle-mute`  
**Description:** Toggle mute status for a room

```bash
curl -X PATCH http://localhost:3000/rooms/65abc123.../toggle-mute \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "status": true,
  "data": {
    "isMuted": true
  },
  "message": "Room mute status toggled"
}
```

## Use Cases

### 1. Display Room List with Unread Indicators
Use `GET /rooms/enhanced` and check:
- `hasUnseenMessages` - Show unread badge
- `lastMessage` - Show preview
- `lastMessageUnseenBy.length` - Show how many haven't seen (for groups)

### 2. Mark Messages as Read
When user opens a room and reads messages:
```javascript
// Get latest message ID in the room
const latestMessageId = messages[0]._id;

// Mark as seen
await fetch(`/rooms/${roomId}/mark-seen/${latestMessageId}`, {
  method: 'PATCH',
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### 3. Show "Seen By" Status
Use `lastMessageUnseenBy` from enhanced room list to show:
- ✓✓ (double check) - Everyone has seen
- ✓ (single check) - Some haven't seen (check `lastMessageUnseenBy` for who)

### 4. Display Member Last Active
Use `GET /rooms/:roomId/members` to show when each member last read messages:
- "Active now" - if `isOnline` is true
- "Read 5 minutes ago" - using `lastSeenAt`

## Migration Notes

### Backward Compatibility
- Old `GET /rooms` endpoint still works
- `members` array in Room schema is still populated during room creation
- Existing code using basic room list will continue to work

### New Features
- Use `GET /rooms/enhanced` for new UI features
- Implement `PATCH /rooms/:roomId/mark-seen/:messageId` for read receipts
- Use `lastMessageUnseenBy` for "seen by" indicators

## Database Indexes

The RoomMember collection has the following indexes for optimal performance:
- Compound unique index: `(roomId, userId)`
- Index: `(userId, isActive)` - For getting user's rooms
- Index: `(roomId, isActive)` - For getting room's members

## WebSocket Integration

**Recommendation:** Emit WebSocket events when:
1. User marks message as seen → Notify other room members
2. New member joins → Update all clients
3. Member leaves → Update all clients

Example:
```typescript
// After marking as seen
socket.to(roomId).emit('memberSeenMessage', {
  roomId,
  userId,
  messageId,
  seenAt: new Date()
});
```

## Best Practices

1. **Use Enhanced Endpoint for UI**
   - Use `GET /rooms/enhanced` for chat list screen
   - Shows unread count, last message, member status

2. **Mark as Seen Intelligently**
   - Mark when user scrolls to latest message
   - Debounce updates (don't update every message)
   - Update when user opens room

3. **Show Typing Indicators**
   - Combine with `isOnline` status from members
   - Show when online members are typing

4. **Performance**
   - Room list queries are optimized with indexes
   - Consider pagination for rooms with many members
   - Cache room list on client, refresh on WebSocket events

## Example Client Implementation

### React Hook for Enhanced Rooms
```typescript
const useEnhancedRooms = () => {
  const [rooms, setRooms] = useState([]);
  
  useEffect(() => {
    const fetchRooms = async () => {
      const response = await fetch('/rooms/enhanced', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setRooms(data.data);
    };
    
    fetchRooms();
  }, []);
  
  return rooms;
};

// Usage
const ChatList = () => {
  const rooms = useEnhancedRooms();
  
  return rooms.map(room => (
    <RoomItem
      key={room._id}
      name={room.name}
      lastMessage={room.lastMessage?.content}
      hasUnread={room.hasUnseenMessages}
      unseenCount={room.lastMessageUnseenBy.length}
    />
  ));
};
```

### Mark as Seen on Message View
```typescript
const useMarkAsSeen = (roomId) => {
  const markSeen = useCallback(async (messageId) => {
    await fetch(`/rooms/${roomId}/mark-seen/${messageId}`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
  }, [roomId]);
  
  return markSeen;
};

// Usage in message list
useEffect(() => {
  if (messages.length > 0) {
    const latestMessage = messages[0];
    markSeen(latestMessage._id);
  }
}, [messages]);
```
