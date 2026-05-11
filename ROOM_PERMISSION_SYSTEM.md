# Room Permission System

## Overview

The room permission system uses **middleware guards** to enforce access control across all room-related endpoints. This ensures that users can only perform actions they're authorized for based on their role and the room's settings.

## Architecture

### Components

1. **RoomPermissionGuard** (`src/rooms/guards/room-permission.guard.ts`)
   - Middleware guard that checks permissions before executing endpoints
   - Validates user membership, role, and room settings
   - Throws `ForbiddenException` if permission denied

2. **RequireRoomPermission Decorator** (`src/rooms/decorators/require-room-permission.decorator.ts`)
   - Decorator to specify required permissions on endpoints
   - Can specify multiple permissions (all must pass)

3. **RoomPermission Enum**
   - Defines all available permission types

## Permission Types

### Basic Permissions
- `IS_MEMBER` - Must be an active member of the room
- `IS_ADMIN` - Must have admin role in the room
- `IS_CREATOR` - Must be the room creator

### Action Permissions
- `CAN_SEND_MESSAGE` - Can send messages (respects room settings)
- `CAN_ADD_MEMBER` - Can add new members (respects room settings)
- `CAN_REMOVE_MEMBER` - Can remove members (respects room settings)
- `CAN_EDIT_ROOM_INFO` - Can edit room name/description (respects room settings)
- `CAN_EDIT_SETTINGS` - Can edit room settings (admin/creator only)
- `CAN_DELETE_MESSAGE` - Can delete messages (respects room settings)
- `CAN_PROMOTE_MEMBER` - Can promote members to admin (admin/creator only)

## Endpoint Permissions

### Rooms Controller (`/rooms`)

#### Protected Endpoints

| Endpoint | Method | Permission | Description |
|----------|--------|------------|-------------|
| `/rooms/:id` | GET | `IS_MEMBER` | Get room details |
| `/rooms/:id` | PATCH | `CAN_EDIT_ROOM_INFO` | Update room details |
| `/rooms/:id/settings` | GET | `IS_MEMBER` | Get room settings |
| `/rooms/:id/settings` | PATCH | `CAN_EDIT_SETTINGS` | Update room settings |

#### Unprotected Endpoints
- `POST /rooms` - Create room (JWT only)
- `GET /rooms` - Get user's rooms (JWT only)
- `GET /rooms/public` - Get public rooms (JWT only)
- `GET /rooms/enhanced` - Get enhanced room list (JWT only)
- `POST /rooms/:id/join` - Join public room (JWT only)

### Participants Controller (`/rooms/:roomId/participants`)

#### Protected Endpoints

| Endpoint | Method | Permission | Description |
|----------|--------|------------|-------------|
| `/rooms/:roomId/participants` | GET | `IS_MEMBER` | List participants |
| `/rooms/:roomId/participants/:userId` | POST | `CAN_ADD_MEMBER` | Add participant |
| `/rooms/:roomId/participants/:userId/invite` | POST | `CAN_ADD_MEMBER` | Invite participant |
| `/rooms/:roomId/participants/mark-seen/:messageId` | PATCH | `IS_MEMBER` | Mark message as seen |
| `/rooms/:roomId/participants/toggle-mute` | PATCH | `IS_MEMBER` | Toggle mute status |
| `/rooms/:roomId/participants/my-info` | GET | `IS_MEMBER` | Get own participant info |
| `/rooms/:roomId/participants/:userId/promote` | PATCH | `CAN_PROMOTE_MEMBER` | Promote to admin |
| `/rooms/:roomId/participants/unread-count` | GET | `IS_MEMBER` | Get unread count |
| `/rooms/:roomId/participants/reset-unread` | PATCH | `IS_MEMBER` | Reset unread count |

#### Special Case Endpoints
- `DELETE /rooms/:roomId/participants/:userId` - Remove participant
  - Users can always remove themselves (leave room)
  - Removing others requires `CAN_REMOVE_MEMBER` permission (checked in controller logic)

### Messages Controller (`/rooms/:roomId/messages`)

#### Protected Endpoints

| Endpoint | Method | Permission | Description |
|----------|--------|------------|-------------|
| `/rooms/:roomId/messages` | POST | `CAN_SEND_MESSAGE` | Send message |
| `/rooms/:roomId/messages` | GET | `IS_MEMBER` | Get messages |
| `/rooms/:roomId/messages/mark-seen` | POST | `IS_MEMBER` | Mark all as seen |
| `/rooms/:roomId/messages/unread` | GET | `IS_MEMBER` | Get unread count |
| `/rooms/:roomId/messages/unread-messages` | GET | `IS_MEMBER` | Get unread messages |

#### Message Actions Controller (`/messages`)
These endpoints use JWT authentication only (permission checks in service layer):
- `PATCH /messages/:id` - Edit message (owner only)
- `DELETE /messages/:id` - Delete message (owner or admin based on room settings)
- `POST /messages/:id/seen` - Mark single message as seen
- `GET /messages/unread/total` - Total unread count
- `GET /messages/unread/by-room` - Unread by room
- `GET /messages/pending` - Pending messages

## Permission Matrix

### How Permissions Are Evaluated

The guard evaluates permissions based on:
1. **User Role** (from Participant document)
2. **Room Settings** (from Room document)
3. **Ownership** (createdBy field in Room)

#### IS_MEMBER
```
✓ User has active participant record
```

#### IS_ADMIN
```
✓ User has participant.role = 'ADMIN'
```

#### IS_CREATOR
```
✓ User ID matches room.createdBy
```

#### CAN_SEND_MESSAGE
```
✓ User is member
  AND
  (room.settings.whoCanSendMessages = 'ALL' OR user is admin)
```

#### CAN_ADD_MEMBER
```
✓ User is member
  AND
  (
    room.settings.whoCanAddMembers = 'ALL' OR
    (room.settings.whoCanAddMembers = 'ADMIN_ONLY' AND user is admin) OR
    (room.settings.whoCanAddMembers = 'CREATOR_ONLY' AND user is creator)
  )
```

#### CAN_REMOVE_MEMBER
```
✓ User is member
  AND
  (
    room.settings.whoCanRemoveMembers = 'ALL' OR
    (room.settings.whoCanRemoveMembers = 'ADMIN_ONLY' AND user is admin) OR
    (room.settings.whoCanRemoveMembers = 'CREATOR_ONLY' AND user is creator)
  )
```

#### CAN_EDIT_ROOM_INFO
```
✓ User is member
  AND
  (
    (room.settings.whoCanEditRoomInfo = 'ADMIN_ONLY' AND user is admin) OR
    (room.settings.whoCanEditRoomInfo = 'CREATOR_ONLY' AND user is creator)
  )
```

#### CAN_EDIT_SETTINGS
```
✓ User is creator OR user is admin
```

#### CAN_PROMOTE_MEMBER
```
✓ User is creator OR user is admin
```

## Usage Examples

### Applying Guard to Endpoint

```typescript
@Get(':id')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.IS_MEMBER)
async getRoomDetails(@Param('id') id: string, @Request() req) {
  return this.roomsService.getRoomDetails(id);
}
```

### Multiple Permissions

```typescript
@Patch(':id/settings')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.IS_MEMBER, RoomPermission.CAN_EDIT_SETTINGS)
async updateSettings(@Param('id') id: string, @Body() dto: UpdateDto) {
  // All specified permissions must pass
}
```

### Accessing Room/Participant in Controller

The guard injects room and participant data into the request:

```typescript
async someEndpoint(@Request() req) {
  const room = req.room;           // Room document
  const participant = req.participant; // Participant document
  const userId = req.user.userId;  // From JWT
}
```

## Room Settings Configuration

Default room settings (can be customized per room):

```typescript
{
  whoCanSendMessages: 'ALL',              // 'ALL' | 'ADMIN_ONLY'
  whoCanAddMembers: 'ADMIN_ONLY',         // 'ALL' | 'ADMIN_ONLY' | 'CREATOR_ONLY'
  whoCanRemoveMembers: 'ADMIN_ONLY',      // 'ALL' | 'ADMIN_ONLY' | 'CREATOR_ONLY'
  whoCanEditRoomInfo: 'ADMIN_ONLY',       // 'ADMIN_ONLY' | 'CREATOR_ONLY'
  deleteMessagePermission: 'ADMIN_CAN_DELETE_ALL', // 'OWN_ONLY' | 'ADMIN_CAN_DELETE_ALL'
  allowFileSharing: true,
  allowMedia: true,
  allowLinks: true
}
```

## Error Handling

### ForbiddenException (403)
Thrown when user lacks required permission:
```json
{
  "status": false,
  "message": "You do not have permission to perform this action (CAN_EDIT_SETTINGS)"
}
```

### NotFoundException (404)
Thrown when room doesn't exist:
```json
{
  "status": false,
  "message": "Room not found"
}
```

## Testing Permissions

To test permissions, ensure:
1. User is authenticated (JWT token)
2. User has appropriate participant record
3. Room settings allow the action
4. User has required role (if applicable)

### Example Test Flow

1. **Create a room** → User becomes creator and admin
2. **Update settings** → `PATCH /rooms/:id/settings` (as creator)
3. **Add member** → `POST /rooms/:roomId/participants/:userId` (as admin)
4. **Promote member** → `PATCH /rooms/:roomId/participants/:userId/promote` (as admin)
5. **Member sends message** → `POST /rooms/:roomId/messages` (as member)
6. **Change to ADMIN_ONLY messaging** → Update settings
7. **Member tries to send** → Should fail with 403

## Benefits

1. **Centralized Permission Logic** - All permission checks in one guard
2. **Declarative** - Easy to see what permissions an endpoint requires
3. **Consistent** - Same logic applied across all protected endpoints
4. **Flexible** - Room settings can change permissions dynamically
5. **Secure** - Permissions checked before endpoint execution
6. **Maintainable** - Easy to add new permission types

## Future Enhancements

Potential additions:
- Role-based permissions beyond admin/member (e.g., moderator)
- Time-based permissions (e.g., mute until specific time)
- Custom permission sets per room type
- Permission inheritance for sub-rooms/threads
- Audit logging for permission checks
