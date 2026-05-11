import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Message, MessageDocument, MessageType, MessageStatus } from './schemas/message.schema';
import { RoomsService } from '../rooms/rooms.service';
import { ParticipantsService } from '../participants/participants.service';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    private roomsService: RoomsService,
    private participantsService: ParticipantsService,
  ) {}

  async sendMessage(
    roomId: string,
    senderId: string,
    content: string,
    type: MessageType = MessageType.TEXT,
    replyTo?: string,
  ): Promise<MessageDocument> {
    // Verify user is a member of the room
    const isMember = await this.roomsService.isMember(roomId, senderId);
    if (!isMember) {
      throw new ForbiddenException('User is not a member of this room');
    }

    // Check if user has permission to send messages
    const canSend = await this.roomsService.canSendMessage(roomId, senderId);
    if (!canSend) {
      throw new ForbiddenException('You do not have permission to send messages in this room');
    }

    const message = new this.messageModel({
      roomId: new Types.ObjectId(roomId),
      senderId: new Types.ObjectId(senderId),
      type,
      content,
      status: MessageStatus.SENT,
      replyTo: replyTo ? new Types.ObjectId(replyTo) : undefined,
    });

    const savedMessage = await message.save();

    // Update room's last message
    await this.roomsService.updateLastMessage(roomId, savedMessage._id.toString());

    // Increment unread count for all room participants except sender
    await this.participantsService.incrementUnreadCountForAll(roomId, senderId);

    // Populate replyTo and senderId before returning
    await savedMessage.populate([
      { path: 'senderId', select: 'name username email' },
      { 
        path: 'replyTo',
        populate: {
          path: 'senderId',
          select: 'name username email'
        }
      }
    ]);

    return savedMessage;
  }

  async getMessagesByRoom(
    roomId: string,
    userId: string,
    limit: number = 50,
    before?: string,
  ): Promise<{ messages: MessageDocument[]; unreadCount: number }> {
    // Verify user is a member of the room
    const isMember = await this.roomsService.isMember(roomId, userId);
    if (!isMember) {
      throw new ForbiddenException('User is not a member of this room');
    }

    const query: any = { roomId: new Types.ObjectId(roomId) };

    // Pagination: get messages before a specific message ID
    if (before) {
      query._id = { $lt: new Types.ObjectId(before) };
    }

    const messages = await this.messageModel
      .find(query)
      .populate('senderId', 'name username email')
      .populate({
        path: 'replyTo',
        populate: {
          path: 'senderId',
          select: 'name username email'
        }
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    let unreadCount = 0;

    // Mark the fetched messages as seen for this user
    if (messages.length > 0) {
      const userObjectId = new Types.ObjectId(userId);
      const messageIdsToMarkSeen = messages
        .filter(msg => !msg.senderId.equals(userObjectId) && !msg.seenBy.some(id => id.equals(userObjectId)))
        .map(msg => msg._id);

      if (messageIdsToMarkSeen.length > 0) {
        await this.messageModel.updateMany(
          {
            _id: { $in: messageIdsToMarkSeen },
          },
          {
            $push: { seenBy: userObjectId },
            status: MessageStatus.SEEN,
          },
        );

        // Update participant's last seen message and get updated unread count
        const latestMessage = messages[0]; // Messages are sorted desc by createdAt
        const participant = await this.participantsService.updateLastSeen(roomId, userId, latestMessage._id.toString());
        unreadCount = participant.unreadCount;
      } else {
        // No new messages to mark, just get current unread count
        unreadCount = await this.participantsService.getUnreadCount(roomId, userId);
      }
    } else {
      // No messages fetched, get current unread count
      unreadCount = await this.participantsService.getUnreadCount(roomId, userId);
    }

    return { messages, unreadCount };
  }

  async editMessage(
    messageId: string,
    userId: string,
    newContent: string,
  ): Promise<MessageDocument> {
    const message = await this.messageModel.findById(messageId);

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Only sender can edit
    if (!message.senderId.equals(new Types.ObjectId(userId))) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    if (message.isDeleted) {
      throw new BadRequestException('Cannot edit deleted message');
    }

    message.content = newContent;
    message.isEdited = true;

    const updatedMessage = await message.save();

    // Populate senderId and replyTo before returning
    await updatedMessage.populate([
      { path: 'senderId', select: 'name username email' },
      { 
        path: 'replyTo',
        populate: {
          path: 'senderId',
          select: 'name username email'
        }
      }
    ]);

    return updatedMessage;
  }

  async deleteMessage(
    messageId: string,
    userId: string,
  ): Promise<MessageDocument> {
    const message = await this.messageModel.findById(messageId);

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check permission to delete message based on room settings
    const canDelete = await this.roomsService.canDeleteMessage(
      message.roomId.toString(),
      userId,
      message.senderId.toString(),
    );

    if (!canDelete) {
      throw new ForbiddenException('You do not have permission to delete this message');
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.content = '[Message deleted]';

    return message.save();
  }

  async markAsDelivered(messageId: string): Promise<void> {
    await this.messageModel.findByIdAndUpdate(messageId, {
      status: MessageStatus.DELIVERED,
    });
  }

  async markAsSeen(
    messageId: string,
    userId: string,
  ): Promise<MessageDocument> {
    const message = await this.messageModel.findById(messageId);

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    const userObjectId = new Types.ObjectId(userId);

    // Don't mark sender's own messages as seen
    if (message.senderId.equals(userObjectId)) {
      return message;
    }

    // Add to seenBy if not already there
    if (!message.seenBy.some((id) => id.equals(userObjectId))) {
      message.seenBy.push(userObjectId);
      message.status = MessageStatus.SEEN;
      await message.save();
    }

    return message;
  }

  async markRoomMessagesAsSeen(
    roomId: string,
    userId: string,
  ): Promise<void> {
    const userObjectId = new Types.ObjectId(userId);

    await this.messageModel.updateMany(
      {
        roomId: new Types.ObjectId(roomId),
        senderId: { $ne: userObjectId },
        seenBy: { $ne: userObjectId },
      },
      {
        $push: { seenBy: userObjectId },
        status: MessageStatus.SEEN,
      },
    );

    // Reset unread count for this room
    await this.participantsService.resetUnreadCount(roomId, userId);
  }

  // ===== Real-time Message Features =====

  /**
   * Mark message as delivered to a specific user
   */
  async markAsDeliveredToUser(
    messageId: string,
    userId: string,
  ): Promise<void> {
    const message = await this.messageModel.findById(messageId);
    if (!message || message.status !== MessageStatus.SENT) {
      return;
    }

    // Update to delivered if not already seen
    if (message.status === MessageStatus.SENT) {
      message.status = MessageStatus.DELIVERED;
      await message.save();
    }
  }

  /**
   * Get unread count for a user in a specific room
   */
  async getUnreadCount(roomId: string, userId: string): Promise<number> {
    return this.participantsService.getUnreadCount(roomId, userId);
  }

  /**
   * Get total unread count across all rooms for a user
   */
  async getTotalUnreadCount(userId: string): Promise<number> {
    const unreadCounts = await this.participantsService.getAllUnreadCounts(userId);
    return unreadCounts.reduce((total, item) => total + item.unreadCount, 0);
  }

  /**
   * Get unread counts for all rooms for a user
   */
  async getUnreadCountsByUser(userId: string): Promise<Record<string, number>> {
    const unreadCounts = await this.participantsService.getAllUnreadCounts(userId);
    const counts: Record<string, number> = {};
    unreadCounts.forEach((item) => {
      counts[item.roomId] = item.unreadCount;
    });
    return counts;
  }

  /**
   * Increment unread count for a user in a room
   */
  async incrementUnreadCount(
    roomId: string,
    userId: string,
    messageId: string,
  ): Promise<void> {
    await this.participantsService.incrementUnreadCount(roomId, userId);
  }

  /**
   * Reset unread count for a user in a room
   */
  async resetUnreadCount(roomId: string, userId: string): Promise<void> {
    await this.participantsService.resetUnreadCount(roomId, userId);
  }

  /**
   * Get pending (undelivered) messages for a user
   */
  async getPendingMessages(userId: string): Promise<MessageDocument[]> {
    // Get all rooms where user is a member
    const rooms = await this.roomsService.getRoomsByUser(userId);
    const roomIds = rooms.map((room) => room._id);

    const userObjectId = new Types.ObjectId(userId);

    // Find messages that:
    // 1. Are in user's rooms
    // 2. Not sent by the user
    // 3. Status is SENT (not delivered yet)
    // 4. Created recently (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.messageModel
      .find({
        roomId: { $in: roomIds },
        senderId: { $ne: userObjectId },
        status: MessageStatus.SENT,
        createdAt: { $gte: sevenDaysAgo },
      })
      .populate('senderId', 'name username email')
      .populate('roomId')
      .sort({ createdAt: 1 })
      .exec();
  }

  /**
   * Bulk mark messages as delivered
   */
  async bulkMarkAsDelivered(messageIds: string[]): Promise<void> {
    await this.messageModel.updateMany(
      {
        _id: { $in: messageIds.map((id) => new Types.ObjectId(id)) },
        status: MessageStatus.SENT,
      },
      {
        $set: { status: MessageStatus.DELIVERED },
      },
    );
  }

  /**
   * Get unread messages for a user in a room
   */
  async getUnreadMessages(
    roomId: string,
    userId: string,
  ): Promise<MessageDocument[]> {
    const userObjectId = new Types.ObjectId(userId);

    return this.messageModel
      .find({
        roomId: new Types.ObjectId(roomId),
        senderId: { $ne: userObjectId },
        seenBy: { $ne: userObjectId },
        isDeleted: false,
      })
      .populate('senderId', 'name username email')
      .sort({ createdAt: 1 })
      .exec();
  }

  /**
   * Get message by ID with full details
   */
  async getMessageById(messageId: string): Promise<MessageDocument> {
    const message = await this.messageModel
      .findById(messageId)
      .populate('senderId', 'name username email')
      .populate({
        path: 'replyTo',
        populate: {
          path: 'senderId',
          select: 'name username email'
        }
      })
      .exec();

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    return message;
  }

  /**
   * Check if user has unread messages in a room
   */
  async hasUnreadMessages(roomId: string, userId: string): Promise<boolean> {
    const count = await this.getUnreadCount(roomId, userId);
    return count > 0;
  }
}
