import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { SendMessageDto, EditMessageDto } from './dto/message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoomPermissionGuard, RoomPermission } from '../rooms/guards/room-permission.guard';
import { RequireRoomPermission } from '../rooms/decorators/require-room-permission.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { ChatGateway } from '../chat/chat.gateway';

@ApiTags('messages')
@ApiBearerAuth('JWT-auth')
@Controller('rooms/:roomId/messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
    @Inject(forwardRef(() => ChatGateway))
    private readonly chatGateway: ChatGateway,
  ) {}

  @Post()
  @ResponseMessage('Message sent successfully')
  @ApiOperation({ summary: 'Send a message to a room' })
  @ApiResponse({ 
    status: 201, 
    description: 'Message sent successfully',
    schema: {
      example: {
        status: true,
        data: {
          _id: '65abc456...',
          roomId: '65abc123...',
          sender: {
            _id: '65abc789...',
            name: 'John Doe',
            username: 'johndoe',
            email: 'john@example.com',
          },
          content: 'Hello!',
          type: 'TEXT',
          status: 'SENT',
          createdAt: '2026-02-07T10:30:00.000Z',
        },
        message: 'Message sent successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 403, 
    description: 'User is not a member of the room',
    schema: {
      example: {
        status: false,
        message: 'User is not a member of the room',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.CAN_SEND_MESSAGE)
  async sendMessage(
    @Param('roomId') roomId: string,
    @Request() req,
    @Body() sendMessageDto: SendMessageDto,
  ) {
    const userId = req.user.userId;
    return this.messagesService.sendMessage(
      roomId,
      userId,
      sendMessageDto.content,
      sendMessageDto.type,
      sendMessageDto.replyTo,
    );
  }

  @Get()
  @ResponseMessage('Messages retrieved successfully')
  @ApiOperation({ summary: 'Get messages from a room (automatically marks fetched messages as seen)' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'before', required: false, type: String })
  @ApiResponse({ 
    status: 200, 
    description: 'List of messages',
    schema: {
      example: {
        status: true,
        data: [
          {
            _id: '65abc456...',
            roomId: '65abc123...',
            sender: {
              _id: '65abc789...',
              name: 'John Doe',
              username: 'johndoe',
              email: 'john@example.com',
            },
            content: 'Hello!',
            type: 'TEXT',
            status: 'DELIVERED',
            createdAt: '2026-02-07T10:30:00.000Z',
          },
        ],
        message: 'Messages retrieved successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 403, 
    description: 'User is not a member of the room',
    schema: {
      example: {
        status: false,
        message: 'User is not a member of the room',
      },
    },
  })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async getMessages(
    @Param('roomId') roomId: string,
    @Request() req,
    @Query('limit') limit?: number,
    @Query('before') before?: string,
  ) {
    const userId = req.user.userId;
    const { messages, unreadCount } = await this.messagesService.getMessagesByRoom(
      roomId,
      userId,
      limit ? parseInt(limit.toString(), 10) : 50,
      before,
    );

    // Emit socket events for mark as seen
    if (messages.length > 0) {
      // Notify room that user has seen messages
      this.chatGateway.server.to(roomId).emit('room:seen-by', {
        roomId: roomId,
        userId: userId,
        messageId: messages[0]._id.toString(), // Latest message
      });

      // Emit updated unread count (already calculated, no extra query needed)
      this.chatGateway.server.to(roomId).emit('unread:updated', {
        roomId: roomId,
        userId: userId,
        count: unreadCount,
      });
    }

    return messages;
  }

  @Post('mark-seen')
  @ApiOperation({ summary: 'Mark all messages in room as seen' })
  @ApiResponse({ status: 200, description: 'Messages marked as seen' })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async markRoomAsSeen(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    await this.messagesService.markRoomMessagesAsSeen(roomId, userId);
    return { success: true };
  }

  @Get('unread')
  @ApiOperation({ summary: 'Get unread count for this room' })
  @ApiResponse({ status: 200, description: 'Unread message count' })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async getUnreadCount(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    const count = await this.messagesService.getUnreadCount(roomId, userId);
    return { roomId, count };
  }

  @Get('unread-messages')
  @ApiOperation({ summary: 'Get list of unread messages in this room' })
  @ApiResponse({ status: 200, description: 'List of unread messages' })
  @UseGuards(RoomPermissionGuard)
  @RequireRoomPermission(RoomPermission.IS_MEMBER)
  async getUnreadMessages(@Param('roomId') roomId: string, @Request() req) {
    const userId = req.user.userId;
    return this.messagesService.getUnreadMessages(roomId, userId);
  }
}

@ApiTags('messages')
@ApiBearerAuth('JWT-auth')
@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessageActionsController {
  constructor(private readonly messagesService: MessagesService) {}

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a message' })
  @ApiResponse({ status: 200, description: 'Message edited successfully' })
  @ApiResponse({ status: 403, description: 'Can only edit own messages' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  async editMessage(
    @Param('id') id: string,
    @Request() req,
    @Body() editMessageDto: EditMessageDto,
  ) {
    const userId = req.user.userId;
    return this.messagesService.editMessage(id, userId, editMessageDto.content);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a message' })
  @ApiResponse({ status: 200, description: 'Message deleted successfully' })
  @ApiResponse({ status: 403, description: 'Can only delete own messages' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  async deleteMessage(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    return this.messagesService.deleteMessage(id, userId);
  }

  @Post(':id/seen')
  @ApiOperation({ summary: 'Mark a message as seen' })
  @ApiResponse({ status: 200, description: 'Message marked as seen' })
  async markAsSeen(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    return this.messagesService.markAsSeen(id, userId);
  }

  @Get('unread/total')
  @ApiOperation({ summary: 'Get total unread count across all rooms' })
  @ApiResponse({ status: 200, description: 'Total unread message count' })
  async getTotalUnreadCount(@Request() req) {
    const userId = req.user.userId;
    const total = await this.messagesService.getTotalUnreadCount(userId);
    return { total };
  }

  @Get('unread/by-room')
  @ApiOperation({ summary: 'Get unread counts for all rooms' })
  @ApiResponse({ status: 200, description: 'Unread counts by room' })
  async getUnreadCountsByRoom(@Request() req) {
    const userId = req.user.userId;
    const counts = await this.messagesService.getUnreadCountsByUser(userId);
    return { counts };
  }

  @Get('pending')
  @ApiOperation({ summary: 'Get pending (undelivered) messages for user' })
  @ApiResponse({ status: 200, description: 'List of pending messages' })
  async getPendingMessages(@Request() req) {
    const userId = req.user.userId;
    return this.messagesService.getPendingMessages(userId);
  }
}
