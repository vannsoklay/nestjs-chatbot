import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Participant, ParticipantDocument, ParticipantRole, InviteStatus } from './schemas/participant.schema';

@Injectable()
export class ParticipantsService {
  constructor(
    @InjectModel(Participant.name)
    private participantModel: Model<ParticipantDocument>,
  ) {}

  async addParticipant(
    roomId: string,
    userId: string,
    role: ParticipantRole = ParticipantRole.MEMBER,
  ): Promise<ParticipantDocument> {
    const existing = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
    });

    if (existing) {
      if (existing.isActive && existing.inviteStatus === InviteStatus.ACCEPTED) {
        throw new BadRequestException('User is already a participant');
      }
      // Reactivate if previously left
      existing.isActive = true;
      existing.leftAt = null;
      existing.joinedAt = new Date();
      existing.inviteStatus = InviteStatus.ACCEPTED;
      return existing.save();
    }

    const participant = new this.participantModel({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      role,
      joinedAt: new Date(),
      isActive: true,
      inviteStatus: InviteStatus.ACCEPTED,
    });

    return participant.save();
  }

  async addParticipants(
    roomId: string,
    userIds: string[],
    creatorId?: string,
  ): Promise<ParticipantDocument[]> {
    const participants = userIds.map((userId) => ({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      role: userId === creatorId ? ParticipantRole.ADMIN : ParticipantRole.MEMBER,
      joinedAt: new Date(),
      isActive: true,
      inviteStatus: InviteStatus.ACCEPTED,
    }));

    return this.participantModel.insertMany(participants, { ordered: false });
  }

  async removeParticipant(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.isActive = false;
    participant.leftAt = new Date();
    return participant.save();
  }

  async getRoomParticipants(roomId: string, activeOnly = true): Promise<ParticipantDocument[]> {
    const query: any = { roomId: new Types.ObjectId(roomId) };
    if (activeOnly) {
      query.isActive = true;
    }

    return this.participantModel
      .find(query)
      .populate('userId', 'name username email isOnline lastSeen')
      .sort({ joinedAt: 1 })
      .exec();
  }

  async getUserRooms(userId: string, activeOnly = true): Promise<ParticipantDocument[]> {
    const query: any = { userId: new Types.ObjectId(userId) };
    if (activeOnly) {
      query.isActive = true;
    }

    return this.participantModel
      .find(query)
      .populate({
        path: 'roomId',
        populate: [
          { path: 'createdBy', select: 'name username email' },
          {
            path: 'lastMessage',
            populate: {
              path: 'senderId',
              select: 'name username email',
            },
          },
        ],
      })
      .sort({ 'roomId.lastActivity': -1 })
      .exec();
  }

  async isParticipant(roomId: string, userId: string): Promise<boolean> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    return !!participant;
  }

  async isAdmin(roomId: string, userId: string): Promise<boolean> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
      role: ParticipantRole.ADMIN,
    });

    return !!participant;
  }

  async updateLastSeen(
    roomId: string,
    userId: string,
    messageId: string,
  ): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.lastSeenMessageId = new Types.ObjectId(messageId);
    participant.lastSeenAt = new Date();
    participant.unreadCount = 0; // Reset unread count when marking as seen
    return participant.save();
  }

  async getParticipantsWhoHaventSeen(
    roomId: string,
    messageId: string,
  ): Promise<ParticipantDocument[]> {
    return this.participantModel
      .find({
        roomId: new Types.ObjectId(roomId),
        isActive: true,
        $or: [
          { lastSeenMessageId: null },
          { lastSeenMessageId: { $ne: new Types.ObjectId(messageId) } },
        ],
      })
      .populate('userId', 'name username email')
      .exec();
  }

  async getParticipantInfo(
    roomId: string,
    userId: string,
  ): Promise<ParticipantDocument | null> {
    return this.participantModel
      .findOne({
        roomId: new Types.ObjectId(roomId),
        userId: new Types.ObjectId(userId),
        isActive: true,
      })
      .populate('userId', 'name username email isOnline lastSeen')
      .populate('lastSeenMessageId')
      .exec();
  }

  async toggleMute(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.isMuted = !participant.isMuted;
    return participant.save();
  }

  async promoteToAdmin(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.role = ParticipantRole.ADMIN;
    return participant.save();
  }

  async getUnreadCount(roomId: string, userId: string): Promise<number> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    return participant?.unreadCount || 0;
  }

  async incrementUnreadCount(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.unreadCount = (participant.unreadCount || 0) + 1;
    return participant.save();
  }

  async incrementUnreadCountForAll(
    roomId: string,
    excludeUserId: string,
  ): Promise<void> {
    await this.participantModel.updateMany(
      {
        roomId: new Types.ObjectId(roomId),
        userId: { $ne: new Types.ObjectId(excludeUserId) },
        isActive: true,
      },
      { $inc: { unreadCount: 1 } },
    );
  }

  async resetUnreadCount(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.unreadCount = 0;
    return participant.save();
  }

  /**
   * Mark all messages in a room as read for a user by updating lastSeenAt
   * This resets the unread count even if there's no specific lastMessage
   */
  async markAllAsRead(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      isActive: true,
    });

    if (!participant) {
      throw new NotFoundException('Participant not found in room');
    }

    participant.lastSeenAt = new Date();
    participant.unreadCount = 0;
    return participant.save();
  }

  async getAllUnreadCounts(userId: string): Promise<{ roomId: string; unreadCount: number }[]> {
    const participants = await this.participantModel
      .find({
        userId: new Types.ObjectId(userId),
        isActive: true,
        unreadCount: { $gt: 0 },
      })
      .select('roomId unreadCount')
      .exec();

    return participants.map((p) => ({
      roomId: p.roomId.toString(),
      unreadCount: p.unreadCount || 0,
    }));
  }

  async createInvite(
    roomId: string,
    userId: string,
    role: ParticipantRole = ParticipantRole.MEMBER,
  ): Promise<ParticipantDocument> {
    const existing = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
    });

    if (existing) {
      if (existing.isActive && existing.inviteStatus === InviteStatus.ACCEPTED) {
        throw new BadRequestException('User is already a participant');
      }
      if (existing.inviteStatus === InviteStatus.PENDING) {
        throw new BadRequestException('User already has a pending invite');
      }
      // Reactivate if previously left
      existing.isActive = true;
      existing.leftAt = null;
      existing.inviteStatus = InviteStatus.PENDING;
      return existing.save();
    }

    const participant = new this.participantModel({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      role,
      inviteStatus: InviteStatus.PENDING,
      isActive: false, // Not active until invite is accepted
    });

    return participant.save();
  }

  async hasPendingInvite(roomId: string, userId: string): Promise<boolean> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      inviteStatus: InviteStatus.PENDING,
    });

    return !!participant;
  }

  async acceptInvite(roomId: string, userId: string): Promise<ParticipantDocument> {
    const participant = await this.participantModel.findOne({
      roomId: new Types.ObjectId(roomId),
      userId: new Types.ObjectId(userId),
      inviteStatus: InviteStatus.PENDING,
    });

    if (!participant) {
      throw new NotFoundException('No pending invite found');
    }

    participant.inviteStatus = InviteStatus.ACCEPTED;
    participant.isActive = true;
    participant.joinedAt = new Date();
    return participant.save();
  }

  async getPendingInvites(userId: string): Promise<ParticipantDocument[]> {
    return this.participantModel
      .find({
        userId: new Types.ObjectId(userId),
        inviteStatus: InviteStatus.PENDING,
      })
      .populate({
        path: 'roomId',
        populate: {
          path: 'createdBy',
          select: 'name username email',
        },
      })
      .exec();
  }

  /**
   * Find a participant in a room (used by guards)
   */
  async findParticipant(
    roomId: string,
    userId: string,
  ): Promise<ParticipantDocument | null> {
    return this.participantModel
      .findOne({
        roomId: new Types.ObjectId(roomId),
        userId: new Types.ObjectId(userId),
      })
      .exec();
  }}