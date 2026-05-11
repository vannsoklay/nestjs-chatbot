import { SetMetadata } from '@nestjs/common';
import { RoomPermission, ROOM_PERMISSIONS_KEY } from '../guards/room-permission.guard';

/**
 * Decorator to specify required room permissions for an endpoint
 * @param permissions - Array of required permissions
 */
export const RequireRoomPermission = (...permissions: RoomPermission[]) =>
  SetMetadata(ROOM_PERMISSIONS_KEY, permissions);
