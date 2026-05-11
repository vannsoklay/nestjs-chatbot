# Room Permission Guard - Quick Reference

## Quick Start

### 1. Import Required Items

```typescript
import { RoomPermissionGuard, RoomPermission } from '../rooms/guards/room-permission.guard';
import { RequireRoomPermission } from '../rooms/decorators/require-room-permission.decorator';
```

### 2. Apply to Endpoint

```typescript
@Get(':roomId/example')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.IS_MEMBER)
async exampleEndpoint(@Param('roomId') roomId: string, @Request() req) {
  // Your code here
  // Access req.room and req.participant if needed
}
```

## Available Permissions

### Basic
- `RoomPermission.IS_MEMBER` - User must be active member
- `RoomPermission.IS_ADMIN` - User must be admin
- `RoomPermission.IS_CREATOR` - User must be room creator

### Actions
- `RoomPermission.CAN_SEND_MESSAGE` - Can send messages
- `RoomPermission.CAN_ADD_MEMBER` - Can add members
- `RoomPermission.CAN_REMOVE_MEMBER` - Can remove members
- `RoomPermission.CAN_EDIT_ROOM_INFO` - Can edit room details
- `RoomPermission.CAN_EDIT_SETTINGS` - Can edit room settings
- `RoomPermission.CAN_DELETE_MESSAGE` - Can delete messages
- `RoomPermission.CAN_PROMOTE_MEMBER` - Can promote to admin

## When to Use Which Permission

| Action | Permission | Notes |
|--------|------------|-------|
| View room details | `IS_MEMBER` | Basic membership check |
| List participants | `IS_MEMBER` | Basic membership check |
| Send message | `CAN_SEND_MESSAGE` | Respects room settings |
| Add member | `CAN_ADD_MEMBER` | Respects room settings |
| Remove member | `CAN_REMOVE_MEMBER` | Special case for self-removal |
| Update room name | `CAN_EDIT_ROOM_INFO` | Respects room settings |
| Update permissions | `CAN_EDIT_SETTINGS` | Admin/creator only |
| Promote member | `CAN_PROMOTE_MEMBER` | Admin/creator only |

## Common Patterns

### Member-Only Endpoint
```typescript
@Get('data')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.IS_MEMBER)
async getData(@Param('roomId') roomId: string) { }
```

### Admin-Only Endpoint
```typescript
@Post('admin-action')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.IS_ADMIN)
async adminAction(@Param('roomId') roomId: string) { }
```

### Settings-Based Permission
```typescript
@Post('send')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.CAN_SEND_MESSAGE)
async sendMessage(@Param('roomId') roomId: string) { }
```

### Multiple Permissions (AND logic)
```typescript
@Patch('critical-update')
@UseGuards(RoomPermissionGuard)
@RequireRoomPermission(RoomPermission.IS_MEMBER, RoomPermission.IS_ADMIN)
async criticalUpdate(@Param('roomId') roomId: string) { }
```

## Room ID Parameter

The guard looks for room ID in:
1. `req.params.roomId` (e.g., `/rooms/:roomId/participants`)
2. `req.params.id` (e.g., `/rooms/:id`)

Make sure your endpoint has one of these parameters!

## Injected Request Properties

After guard passes, these are available:

```typescript
req.user.userId    // User ID from JWT (always available)
req.room          // Complete Room document
req.participant   // Complete Participant document
```

## Module Setup

### In rooms.module.ts
```typescript
providers: [RoomPermissionGuard],
exports: [RoomPermissionGuard],
```

### In other modules
```typescript
imports: [RoomsModule, ParticipantsModule]
```

## Testing

### Valid Request
```bash
# As admin, send message
curl -X POST /rooms/room123/messages \
  -H "Authorization: Bearer <jwt>" \
  -d '{"content": "Hello"}'
```

### Invalid Request (403)
```bash
# As member in ADMIN_ONLY messaging room
curl -X POST /rooms/room123/messages \
  -H "Authorization: Bearer <jwt>" \
  -d '{"content": "Hello"}'
# Returns: "You do not have permission to perform this action (CAN_SEND_MESSAGE)"
```

## Checklist for New Endpoints

- [ ] Import guard and decorator
- [ ] Add `@UseGuards(RoomPermissionGuard)`
- [ ] Add `@RequireRoomPermission(...)` with appropriate permission(s)
- [ ] Ensure `:roomId` or `:id` parameter exists
- [ ] Import RoomsModule and ParticipantsModule if needed
- [ ] Test with different user roles
- [ ] Test with different room settings

## Common Mistakes

❌ **Forgetting to import modules**
```typescript
// Missing RoomsModule import in module
```

❌ **Wrong parameter name**
```typescript
@Get(':room/data')  // Should be :roomId or :id
```

❌ **Guard without decorator**
```typescript
@UseGuards(RoomPermissionGuard)
// Missing @RequireRoomPermission - guard will pass everything
```

❌ **Using wrong permission**
```typescript
@RequireRoomPermission(RoomPermission.IS_ADMIN)
// When you should use CAN_EDIT_ROOM_INFO to respect settings
```

## Need Help?

See full documentation: [ROOM_PERMISSION_SYSTEM.md](./ROOM_PERMISSION_SYSTEM.md)
