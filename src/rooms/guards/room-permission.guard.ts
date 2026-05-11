import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoomsService } from '../rooms.service';
import { ParticipantsService } from '../../participants/participants.service';
import { ParticipantRole } from '../../participants/schemas/participant.schema';

export enum RoomPermission {
  // Basic permissions
  IS_MEMBER = 'IS_MEMBER',                    // Must be a member of the room
  IS_ADMIN = 'IS_ADMIN',                      // Must be admin in the room
  IS_CREATOR = 'IS_CREATOR',                  // Must be the room creator
  
  // Specific action permissions
  CAN_SEND_MESSAGE = 'CAN_SEND_MESSAGE',      // Can send messages
  CAN_ADD_MEMBER = 'CAN_ADD_MEMBER',          // Can add members
  CAN_REMOVE_MEMBER = 'CAN_REMOVE_MEMBER',    // Can remove members
  CAN_EDIT_ROOM_INFO = 'CAN_EDIT_ROOM_INFO',  // Can edit room info
  CAN_EDIT_SETTINGS = 'CAN_EDIT_SETTINGS',    // Can edit room settings
  CAN_DELETE_MESSAGE = 'CAN_DELETE_MESSAGE',  // Can delete messages
  CAN_PROMOTE_MEMBER = 'CAN_PROMOTE_MEMBER',  // Can promote members to admin
}

export const ROOM_PERMISSIONS_KEY = 'roomPermissions';

@Injectable()
export class RoomPermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private roomsService: RoomsService,
    private participantsService: ParticipantsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<RoomPermission[]>(
      ROOM_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.userId;
    const roomId = request.params?.roomId || request.params?.id;

    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!roomId) {
      throw new ForbiddenException('Room ID not provided');
    }

    // Get room details
    const room = await this.roomsService.findById(roomId);
    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Get participant info
    const participant = await this.participantsService.findParticipant(roomId, userId);
    
    // Check each required permission
    for (const permission of requiredPermissions) {
      const hasPermission = await this.checkPermission(
        permission,
        userId,
        roomId,
        room,
        participant,
      );

      if (!hasPermission) {
        throw new ForbiddenException(
          `You do not have permission to perform this action (${permission})`,
        );
      }
    }

    // Store room and participant in request for later use
    request.room = room;
    request.participant = participant;

    return true;
  }

  private async checkPermission(
    permission: RoomPermission,
    userId: string,
    roomId: string,
    room: any,
    participant: any,
  ): Promise<boolean> {
    const isCreator = room.createdBy.toString() === userId;
    const isAdmin = participant?.role === ParticipantRole.ADMIN;
    const isMember = participant?.isActive === true;

    switch (permission) {
      case RoomPermission.IS_MEMBER:
        return isMember;

      case RoomPermission.IS_ADMIN:
        return isAdmin;

      case RoomPermission.IS_CREATOR:
        return isCreator;

      case RoomPermission.CAN_SEND_MESSAGE:
        if (!isMember) return false;
        if (room.settings?.whoCanSendMessages === 'ADMIN_ONLY') {
          return isAdmin;
        }
        return true;

      case RoomPermission.CAN_ADD_MEMBER:
        if (!isMember) return false;
        const addPermission = room.settings?.whoCanAddMembers || 'ADMIN_ONLY';
        if (addPermission === 'ALL') return true;
        if (addPermission === 'ADMIN_ONLY') return isAdmin;
        if (addPermission === 'CREATOR_ONLY') return isCreator;
        return false;

      case RoomPermission.CAN_REMOVE_MEMBER:
        if (!isMember) return false;
        const removePermission = room.settings?.whoCanRemoveMembers || 'ADMIN_ONLY';
        if (removePermission === 'ALL') return true;
        if (removePermission === 'ADMIN_ONLY') return isAdmin;
        if (removePermission === 'CREATOR_ONLY') return isCreator;
        return false;

      case RoomPermission.CAN_EDIT_ROOM_INFO:
        if (!isMember) return false;
        const editPermission = room.settings?.whoCanEditRoomInfo || 'ADMIN_ONLY';
        if (editPermission === 'ADMIN_ONLY') return isAdmin;
        if (editPermission === 'CREATOR_ONLY') return isCreator;
        return false;

      case RoomPermission.CAN_EDIT_SETTINGS:
        // Only creator or admin can edit settings
        return isCreator || isAdmin;

      case RoomPermission.CAN_DELETE_MESSAGE:
        if (!isMember) return false;
        const deletePermission = room.settings?.deleteMessagePermission || 'ADMIN_CAN_DELETE_ALL';
        if (deletePermission === 'ADMIN_CAN_DELETE_ALL') {
          return isAdmin;
        }
        // For OWN_ONLY, need to check message ownership (handled in service)
        return isMember;

      case RoomPermission.CAN_PROMOTE_MEMBER:
        // Only creator or admin can promote members
        return isCreator || isAdmin;

      default:
        return false;
    }
  }
}
