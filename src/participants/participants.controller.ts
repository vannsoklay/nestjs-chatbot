import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ParticipantsService } from './participants.service';
import { RoomsService } from '../rooms/rooms.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoomPermissionGuard, RoomPermission } from '../rooms/guards/room-permission.guard';
import { RequireRoomPermission } from '../rooms/decorators/require-room-permission.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('participants')
@ApiBearerAuth('JWT-auth')
@Controller('rooms/:roomId/participants')
@UseGuards(JwtAuthGuard)
export class ParticipantsController {
  constructor(
    private readonly participantsService: ParticipantsService,
    private readonly roomsService: RoomsService,
  ) {}

  @Get()
  @ResponseMessage('Participants retrieved successfully')
  @ApiOperation({ summary: 'Get all participants in a room' })
  @ApiResponse({
    status: 200,
    description: 'List of participants',
    schema: {
      example: {
        status: true,
        data: [
          {
            userId: {
              _id: '65user1...',
              name: 'John Doe',
              username: 'johndoe',
              email: 'john@example.com',
              isOnline: true,
            },
            role: 'ADMIN',
            joinedAt: '2026-02-01T10:00:00.000Z',
            lastSeenMessageId: '65msg123...',
            lastSeenAt: '2026-02-08T09:30:00.000Z',
            isMuted: false,
          },
        ],
        message: 'Participants retrieved successfully',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async getParticipants(@Param('roomId') roomId: string) {
    return this.participantsService.getRoomParticipants(roomId, true);
  }

  @Post(':userId')
  @ResponseMessage('Participant added successfully')
  @ApiOperation({ summary: 'Add a participant to the room' })
  @ApiResponse({
    status: 201,
    description: 'Participant added',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          userId: '65user456...',
          role: 'MEMBER',
          joinedAt: '2026-02-08T10:30:00.000Z',
          isActive: true,
        },
        message: 'Participant added successfully',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'User is already a participant',
    schema: {
      example: {
        status: false,
        message: 'User is already a participant',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.CAN_ADD_MEMBER)
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.CAN_ADD_MEMBER)
  async addParticipant(
    @Param('roomId') roomId: string,
    @Param('userId') userId: string,
    @Request() req,
  ) {
    // Permission already checked by guard
    return this.participantsService.addParticipant(roomId, userId);
  }

  @Post(':userId/invite')
  @ResponseMessage('Participant invited successfully')
  @ApiOperation({ summary: 'Invite a user to the room (creates pending invite)' })
  @ApiResponse({
    status: 201,
    description: 'Participant invited',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          userId: '65user456...',
          role: 'MEMBER',
          inviteStatus: 'PENDING',
          isActive: false,
        },
        message: 'Participant invited successfully',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'User already has a pending invite or is already a participant',
    schema: {
      example: {
        status: false,
        message: 'User already has a pending invite',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.CAN_ADD_MEMBER)
  async inviteParticipant(
    @Param('roomId') roomId: string,
    @Param('userId') userId: string,
  ) {
    return this.participantsService.createInvite(roomId, userId);
  }

  @Delete(':userId')
  @ResponseMessage('Participant removed successfully')
  @ApiOperation({ summary: 'Remove a participant from the room' })
  @ApiResponse({
    status: 200,
    description: 'Participant removed',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          userId: '65user456...',
          isActive: false,
          leftAt: '2026-02-08T10:35:00.000Z',
        },
        message: 'Participant removed successfully',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Participant not found',
    schema: {
      example: {
        status: false,
        message: 'Participant not found in room',
      },
    },
  })
  async removeParticipant(
    @Param('roomId') roomId: string,
    @Param('userId') userId: string,
    @Request() req,
  ) {
    const requesterId = req.user.userId;
    
    // If removing someone else, require permission (checked by guard)
    if (requesterId !== userId) {
      // Apply guard dynamically for removing others
      await this.checkRemovePermission(roomId, requesterId);
    }
    // Users can always remove themselves (leave room)

    return this.participantsService.removeParticipant(roomId, userId);
  }

  private async checkRemovePermission(roomId: string, userId: string) {
    const canRemove = await this.roomsService.canRemoveMember(roomId, userId);
    if (!canRemove) {
      throw new ForbiddenException('You do not have permission to remove members from this room');
    }
  }

  @Patch('mark-seen/:messageId')
  @ResponseMessage('Message marked as seen')
  @ApiOperation({ summary: 'Mark a message as seen' })
  @ApiResponse({
    status: 200,
    description: 'Message marked as seen',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          userId: '65user456...',
          lastSeenMessageId: '65msg789...',
          lastSeenAt: '2026-02-08T10:40:00.000Z',
        },
        message: 'Message marked as seen',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async markAsSeen(
    @Param('roomId') roomId: string,
    @Param('messageId') messageId: string,
    @Request() req,
  ) {
    const userId = req.user.userId;
    return this.participantsService.updateLastSeen(roomId, userId, messageId);
  }

  @Patch('toggle-mute')
  @ResponseMessage('Mute status toggled')
  @ApiOperation({ summary: 'Toggle mute status for the room' })
  @ApiResponse({
    status: 200,
    description: 'Mute status toggled',
    schema: {
      example: {
        status: true,
        data: {
          isMuted: true,
        },
        message: 'Mute status toggled',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async toggleMute(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    return this.participantsService.toggleMute(roomId, userId);
  }

  @Get('my-info')
  @ResponseMessage('Participant info retrieved')
  @ApiOperation({ summary: 'Get current user participant info for this room' })
  @ApiResponse({
    status: 200,
    description: 'Participant information',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          userId: {
            _id: '65user456...',
            name: 'John Doe',
            username: 'johndoe',
            isOnline: true,
          },
          role: 'MEMBER',
          joinedAt: '2026-02-01T10:00:00.000Z',
          lastSeenMessageId: '65msg789...',
          lastSeenAt: '2026-02-08T09:30:00.000Z',
          isMuted: false,
        },
        message: 'Participant info retrieved',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async getMyInfo(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    return this.participantsService.getParticipantInfo(roomId, userId);
  }

  @Patch(':userId/promote')
  @ResponseMessage('Participant promoted to admin')
  @ApiOperation({ summary: 'Promote a participant to admin role' })
  @ApiResponse({
    status: 200,
    description: 'Participant promoted',
    schema: {
      example: {
        status: true,
        data: {
          userId: '65user456...',
          role: 'ADMIN',
        },
        message: 'Participant promoted to admin',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.CAN_PROMOTE_MEMBER)
  async promoteToAdmin(
    @Param('roomId') roomId: string,
    @Param('userId') userId: string,
  ) {
    return this.participantsService.promoteToAdmin(roomId, userId);
  }

  @Get('unread-count')
  @ResponseMessage('Unread count retrieved')
  @ApiOperation({ summary: 'Get unread message count for current user in this room' })
  @ApiResponse({
    status: 200,
    description: 'Unread count',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          unreadCount: 5,
        },
        message: 'Unread count retrieved',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async getUnreadCount(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    const count = await this.participantsService.getUnreadCount(roomId, userId);
    return { roomId, unreadCount: count };
  }

  @Patch('reset-unread')
  @ResponseMessage('Unread count reset')
  @ApiOperation({ summary: 'Reset unread count for current user in this room' })
  @ApiResponse({
    status: 200,
    description: 'Unread count reset',
    schema: {
      example: {
        status: true,
        data: {
          roomId: '65room123...',
          unreadCount: 0,
        },
        message: 'Unread count reset',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async resetUnreadCount(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    return this.participantsService.resetUnreadCount(roomId, userId);
  }
}
