import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';
import { WsJwtGuard } from '../auth/guards/ws-jwt.guard';
import { PresenceService } from '../presence/presence.service';
import { UsersService } from '../users/users.service';
import { RoomsService } from '../rooms/rooms.service';
import { MessagesService } from '../messages/messages.service';
import { RoomType } from '../rooms/schemas/room.schema';
import { MessageType } from '../messages/schemas/message.schema';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private presenceService: PresenceService,
    private usersService: UsersService,
    private roomsService: RoomsService,
    private messagesService: MessagesService,
  ) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway initialized');
  }

  async handleConnection(client: Socket) {
    this.logger.log(`Client attempting to connect: ${client.id}`);
    
    // Send initial connection event
    client.emit('connected', {
      socketId: client.id,
      timestamp: new Date(),
      message: 'Connected to server. Please authenticate.',
    });
  }

  async handleDisconnect(client: Socket) {
    const user = await this.presenceService.setUserOffline(client.id);
    
    if (user) {
      await this.usersService.updateOnlineStatus(user.userId, false, client.id);

      // Check if user has other active devices
      const socketCount = await this.presenceService.getUserSocketCount(
        user.userId,
      );

      // Broadcast to all clients that user went offline (if no other devices)
      if (socketCount === 0) {
        this.server.emit('user:offline', {
          userId: user.userId,
          email: user.email,
          socketId: client.id,
          timestamp: new Date(),
        });
      }

      this.logger.log(
        `User disconnected: ${user.email} (${client.id}) - Remaining devices: ${socketCount}`,
      );
    } else {
      this.logger.log(`Unauthenticated client disconnected: ${client.id}`);
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('auth')
  async handleAuth(@ConnectedSocket() client: Socket) {
    const user = client.data.user;

    try {
      // Set user as online
      await this.presenceService.setUserOnline(
        user.userId,
        user.email,
        client.id,
      );
      await this.usersService.updateOnlineStatus(user.userId, true, client.id);

      // Get online users list
      const onlineUsers = await this.presenceService.getOnlineUsers();
      const uniqueUsers = this.getUniqueUsersList(onlineUsers);

      // Broadcast to all clients that user is online
      this.server.emit('user:online', {
        userId: user.userId,
        email: user.email,
        socketId: client.id,
        timestamp: new Date(),
      });

      // Send online users list to the connected client
      client.emit('presence:list', uniqueUsers);

      // Send success response
      client.emit('auth:success', {
        status: 'authenticated',
        userId: user.userId,
        email: user.email,
        onlineUsersCount: uniqueUsers.length,
      });

      this.logger.log(`User authenticated: ${user.email} (${client.id})`);
      
      return { status: 'authenticated', userId: user.userId };
    } catch (error) {
      this.logger.error(`Auth error for ${user.email}:`, error);
      client.emit('auth:error', {
        message: 'Authentication failed',
        error: error.message,
      });
      throw error;
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('ping')
  async handlePing(@ConnectedSocket() client: Socket) {
    const timestamp = new Date();
    
    // Update heartbeat in presence service
    await this.presenceService.updateHeartbeat(client.id);
    
    client.emit('pong', { timestamp });
    return { status: 'pong', timestamp };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('get:online-users')
  async handleGetOnlineUsers(@ConnectedSocket() client: Socket) {
    const onlineUsers = await this.presenceService.getOnlineUsers();
    const uniqueUsers = this.getUniqueUsersList(onlineUsers);
    
    client.emit('presence:list', uniqueUsers);
    return { onlineUsers: uniqueUsers };
  }

  // Room Events
  @UseGuards(WsJwtGuard)
  @SubscribeMessage('room:create')
  async handleCreateRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { name: string; type?: string; memberIds?: string[] },
  ) {
    const user = client.data.user;

    try {
      const roomType = data.type === 'private' ? RoomType.PRIVATE : RoomType.GROUP;
      const room = await this.roomsService.createRoom(
        data.name,
        roomType,
        user.userId,
        data.memberIds || [],
      );

      // Join the room's socket.io room
      client.join(room._id.toString());

      // Notify all members to join the room
      if (data.memberIds && data.memberIds.length > 0) {
        data.memberIds.forEach((memberId) => {
          this.server.emit(`room:invite:${memberId}`, {
            room,
            invitedBy: user.email,
          });
        });
      }

      client.emit('room:created', { room });
      this.logger.log(`Room created: ${room.name} by ${user.email}`);
      
      return { success: true, room };
    } catch (error) {
      this.logger.error(`Error creating room:`, error);
      client.emit('room:error', {
        message: 'Failed to create room',
        error: error.message,
      });
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('room:join')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;

    try {
      const isMember = await this.roomsService.isMember(data.roomId, user.userId);
      
      if (!isMember) {
        client.emit('room:error', {
          message: 'You are not a member of this room',
        });
        return { success: false, error: 'Not a member' };
      }

      // Join the room's socket.io room
      client.join(data.roomId);

      // Get room details
      const room = await this.roomsService.getRoomDetails(data.roomId);

      // Notify other members
      client.to(data.roomId).emit('room:user-joined', {
        roomId: data.roomId,
        user: { userId: user.userId, email: user.email },
      });

      client.emit('room:joined', { room });
      this.logger.log(`User ${user.email} joined room ${data.roomId}`);
      
      return { success: true, room };
    } catch (error) {
      this.logger.error(`Error joining room:`, error);
      client.emit('room:error', {
        message: 'Failed to join room',
        error: error.message,
      });
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('room:leave')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;

    try {
      // Leave the socket.io room
      client.leave(data.roomId);

      // Notify other members
      client.to(data.roomId).emit('room:user-left', {
        roomId: data.roomId,
        user: { userId: user.userId, email: user.email },
      });

      client.emit('room:left', { roomId: data.roomId });
      this.logger.log(`User ${user.email} left room ${data.roomId}`);
      
      return { success: true };
    } catch (error) {
      this.logger.error(`Error leaving room:`, error);
      return { success: false, error: error.message };
    }
  }

  // Message Events
  @UseGuards(WsJwtGuard)
  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      roomId: string;
      content: string;
      type?: string;
      replyTo?: string;
    },
  ) {
    const user = client.data.user;

    try {
      const messageType = data.type === 'text' || !data.type 
        ? MessageType.TEXT 
        : (data.type.toUpperCase() as MessageType);

      const message = await this.messagesService.sendMessage(
        data.roomId,
        user.userId,
        data.content,
        messageType,
        data.replyTo,
      );

      // Get full user data for sender info
      const senderUser = await this.usersService.findById(user.userId);

      // Broadcast to all users in the room
      this.server.to(data.roomId).emit('message:new', {
        message: {
          ...message.toObject(),
          sender: {
            userId: user.userId,
            email: user.email,
            name: senderUser?.name || '',
            username: senderUser?.username || user.email,
          },
        },
      });

      // Get room details to send unread count updates to members
      const room = await this.roomsService.getRoomDetails(data.roomId);
      
      // Send unread count updates to each member except sender
      for (const member of room.members) {
        const memberId = (member as any)._id.toString();
        if (memberId !== user.userId) {
          const unreadCount = await this.messagesService.getUnreadCount(data.roomId, memberId);
          const memberUser = await this.usersService.findById(memberId);
          
          if (memberUser && memberUser.socketIds.length > 0) {
            // Emit to all sockets of this member
            memberUser.socketIds.forEach(socketId => {
              this.server.to(socketId).emit('unread:updated', {
                roomId: data.roomId,
                count: unreadCount,
              });
            });
          }
        }
      }

      client.emit('message:sent', { message });
      this.logger.log(
        `Message sent by ${user.email} in room ${data.roomId}`,
      );
      
      return { success: true, message };
    } catch (error) {
      this.logger.error(`Error sending message:`, error);
      client.emit('message:error', {
        message: 'Failed to send message',
        error: error.message,
      });
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('message:edit')
  async handleEditMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; content: string; roomId: string },
  ) {
    const user = client.data.user;

    try {
      const message = await this.messagesService.editMessage(
        data.messageId,
        user.userId,
        data.content,
      );

      // Broadcast complete message object to all users in the room
      this.server.to(data.roomId).emit('message:edited', {
        message: message.toObject(),
      });

      client.emit('message:edit-success', { message });
      
      return { success: true, message };
    } catch (error) {
      this.logger.error(`Error editing message:`, error);
      client.emit('message:error', {
        message: 'Failed to edit message',
        error: error.message,
      });
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('message:delete')
  async handleDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; roomId: string },
  ) {
    const user = client.data.user;

    try {
      const message = await this.messagesService.deleteMessage(
        data.messageId,
        user.userId,
      );

      // Broadcast to all users in the room
      this.server.to(data.roomId).emit('message:deleted', {
        message: message.toObject(),
      });

      client.emit('message:delete-success', { message });
      
      return { success: true, message };
    } catch (error) {
      this.logger.error(`Error deleting message:`, error);
      client.emit('message:error', {
        message: 'Failed to delete message',
        error: error.message,
      });
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('message:seen')
  async handleMessageSeen(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; roomId: string },
  ) {
    const user = client.data.user;

    try {
      const message = await this.messagesService.markAsSeen(
        data.messageId,
        user.userId,
      );

      // Notify the sender
      this.server.to(data.roomId).emit('message:seen-by', {
        messageId: data.messageId,
        userId: user.userId,
      });

      // Update unread count for this user
      const unreadCount = await this.messagesService.getUnreadCount(
        data.roomId,
        user.userId,
      );
      
      client.emit('unread:updated', {
        roomId: data.roomId,
        count: unreadCount,
      });

      return { success: true, message };
    } catch (error) {
      this.logger.error(`Error marking message as seen:`, error);
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('room:mark-seen')
  async handleMarkRoomSeen(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;

    try {
      await this.messagesService.markRoomMessagesAsSeen(
        data.roomId,
        user.userId,
      );

      // Notify room members
      this.server.to(data.roomId).emit('room:seen-by', {
        roomId: data.roomId,
        userId: user.userId,
      });

      // Update unread count for this user (should be 0 now)
      client.emit('unread:updated', {
        roomId: data.roomId,
        count: 0,
      });

      return { success: true };
    } catch (error) {
      this.logger.error(`Error marking room as seen:`, error);
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('unread:get')
  async handleGetUnread(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId?: string },
  ) {
    const user = client.data.user;

    try {
      if (data.roomId) {
        // Get unread count for specific room
        const count = await this.messagesService.getUnreadCount(
          data.roomId,
          user.userId,
        );
        return { success: true, roomId: data.roomId, count };
      } else {
        // Get unread counts for all rooms
        const counts = await this.messagesService.getUnreadCountsByUser(
          user.userId,
        );
        const total = await this.messagesService.getTotalUnreadCount(
          user.userId,
        );
        return { success: true, counts, total };
      }
    } catch (error) {
      this.logger.error(`Error getting unread counts:`, error);
      return { success: false, error: error.message };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;

    client.to(data.roomId).emit('user:typing', {
      roomId: data.roomId,
      user: { userId: user.userId, email: user.email },
    });

    return { success: true };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const user = client.data.user;

    client.to(data.roomId).emit('user:stopped-typing', {
      roomId: data.roomId,
      user: { userId: user.userId, email: user.email },
    });

    return { success: true };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('leave')
  async handleLeave(@ConnectedSocket() client: Socket) {
    const user = client.data.user;
    
    // Manually disconnect the user
    await this.handleDisconnect(client);
    
    client.emit('leave:success', {
      message: 'Successfully disconnected',
      timestamp: new Date(),
    });
    
    client.disconnect(true);
    
    this.logger.log(`User manually left: ${user.email} (${client.id})`);
    return { status: 'disconnected' };
  }

  // Helper method to get unique users (in case of multi-device)
  private getUniqueUsersList(onlineUsers: any[]): any[] {
    const userMap = new Map();
    
    onlineUsers.forEach((user) => {
      if (!userMap.has(user.userId)) {
        userMap.set(user.userId, {
          userId: user.userId,
          email: user.email,
          deviceCount: 1,
          connectedAt: user.connectedAt,
        });
      } else {
        const existing = userMap.get(user.userId);
        existing.deviceCount++;
      }
    });
    
    return Array.from(userMap.values());
  }
}
