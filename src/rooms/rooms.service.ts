import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { 
  Room, 
  RoomDocument, 
  RoomType, 
  RoomPrivacy,
  MessagePermission, 
  MemberManagePermission, 
  EditInfoPermission,
  DeleteMessagePermission 
} from './schemas/room.schema';
import { ParticipantsService } from '../participants/participants.service';
import { ParticipantRole } from '../participants/schemas/participant.schema';

@Injectable()
export class RoomsService {
  constructor(
    @InjectModel(Room.name) private roomModel: Model<RoomDocument>,
    private participantsService: ParticipantsService,
  ) {}

  async createRoom(
    name: string,
    type: RoomType = RoomType.GROUP,
    createdBy: string,
    memberIds: string[] = [],
    description?: string,
    privacy: RoomPrivacy = RoomPrivacy.PRIVATE,
  ): Promise<RoomDocument> {
    // For private rooms, ensure exactly 2 members (creator + 1 other)
    if (type === RoomType.PRIVATE) {
      if (memberIds.length !== 1) {
        throw new BadRequestException('Private room must have exactly 2 members');
      }

      // Check if private room already exists between these users
      const existingRoom = await this.findPrivateRoom(
        createdBy,
        memberIds[0],
      );
      if (existingRoom) {
        return existingRoom;
      }
    }

    // Build members array (include creator) - keep for backward compatibility
    const members = [
      new Types.ObjectId(createdBy),
      ...memberIds.map((id) => new Types.ObjectId(id)),
    ];

    const room = new this.roomModel({
      name,
      description,
      type,
      privacy,
      members,
      createdBy: new Types.ObjectId(createdBy),
      isActive: true,
      lastActivity: new Date(),
    });

    const savedRoom = await room.save();

    // Create room participants in separate collection
    const allMemberIds = [createdBy, ...memberIds];
    await this.participantsService.addParticipants(
      savedRoom._id.toString(),
      allMemberIds,
      createdBy,
    );

    return savedRoom;
  }

  async getRoomsByUser(userId: string): Promise<RoomDocument[]> {
    return this.roomModel
      .find({
        members: new Types.ObjectId(userId),
        isActive: true,
      })
      .populate('members', 'name username email')
      .populate('createdBy', 'name username email')
      .populate({
        path: 'lastMessage',
        populate: {
          path: 'senderId',
          select: 'name username email',
        },
      })
      .sort({ lastActivity: -1 })
      .exec();
  }

  async getRoomsByUserWithMemberInfo(userId: string): Promise<any[]> {
    const roomParticipants = await this.participantsService.getUserRooms(userId, true);

    const enrichedRooms = await Promise.all(
      roomParticipants.map(async (membership: any) => {
        const room = membership.roomId;
        
        if (!room) return null;

        // Get all participants of this room
        const allParticipants = await this.participantsService.getRoomParticipants(
          room._id.toString(),
          true,
        );

        // If there's a last message, check who hasn't seen it
        let unseenBy: any[] = [];
        if (room.lastMessage) {
          const participantsWhoHaventSeen = await this.participantsService.getParticipantsWhoHaventSeen(
            room._id.toString(),
            room.lastMessage._id.toString(),
          );
          unseenBy = participantsWhoHaventSeen.map((m: any) => ({
            userId: m.userId._id,
            name: m.userId.name,
            username: m.userId.username,
          }));
        }

        return {
          _id: room._id,
          name: room.name,
          type: room.type,
          isActive: room.isActive,
          lastActivity: room.lastActivity,
          createdBy: room.createdBy,
          lastMessage: room.lastMessage,
          // Participant-specific data
          participantInfo: {
            role: membership.role,
            joinedAt: membership.joinedAt,
            lastSeenMessageId: membership.lastSeenMessageId,
            lastSeenAt: membership.lastSeenAt,
            isMuted: membership.isMuted,
            unreadCount: membership.unreadCount || 0,
          },
          // All room participants
          participants: allParticipants.map((m: any) => ({
            userId: m.userId._id,
            name: m.userId.name,
            username: m.userId.username,
            email: m.userId.email,
            isOnline: m.userId.isOnline,
            role: m.role,
            joinedAt: m.joinedAt,
          })),
          // Last message seen status
          lastMessageUnseenBy: unseenBy,
          hasUnseenMessages: (membership.unreadCount || 0) > 0,
        };
      }),
    );

    return enrichedRooms.filter((room) => room !== null);
  }

  async getRoomDetails(roomId: string): Promise<RoomDocument> {
    const room = await this.roomModel
      .findById(roomId)
      .populate('members', 'name username email')
      .populate('createdBy', 'name username email')
      .populate({
        path: 'lastMessage',
        populate: {
          path: 'senderId',
          select: 'name username email',
        },
      })
      .exec();

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room;
  }

  async updateRoom(
    roomId: string,
    userId: string,
    updateData: { name?: string; description?: string; privacy?: RoomPrivacy },
  ): Promise<RoomDocument> {
    const room = await this.roomModel.findById(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Check permission to edit room info
    const canEdit = await this.canEditRoomInfo(roomId, userId);
    if (!canEdit) {
      throw new ForbiddenException('You do not have permission to edit room information');
    }

    if (updateData.name) {
      room.name = updateData.name;
    }

    if (updateData.description !== undefined) {
      room.description = updateData.description;
    }

    if (updateData.privacy) {
      room.privacy = updateData.privacy;
    }

    return room.save();
  }

  async joinRoom(roomId: string, userId: string): Promise<RoomDocument> {
    const room = await this.roomModel.findById(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    if (!room.isActive) {
      throw new BadRequestException('Room is not active');
    }

    // Check if user is already a member
    const isMember = await this.isMember(roomId, userId);
    if (isMember) {
      throw new BadRequestException('You are already a member of this room');
    }

    // For public rooms, allow anyone to join without invite
    if (room.privacy === RoomPrivacy.PUBLIC) {
      // Add user to participants
      await this.participantsService.addParticipant(roomId, userId);

      // Add user to room members if not already there
      const userObjectId = new Types.ObjectId(userId);
      if (!room.members.some((m) => m.equals(userObjectId))) {
        room.members.push(userObjectId);
        await room.save();
      }

      return room;
    }

    // For private rooms, check if user has a pending invite
    const hasInvite = await this.participantsService.hasPendingInvite(roomId, userId);
    if (!hasInvite) {
      throw new BadRequestException('You do not have an invite to this room');
    }

    // Accept the invite
    await this.participantsService.acceptInvite(roomId, userId);

    // Add user to room members if not already there
    const userObjectId = new Types.ObjectId(userId);
    if (!room.members.some((m) => m.equals(userObjectId))) {
      room.members.push(userObjectId);
      await room.save();
    }

    return room;
  }

  async getPublicRooms(userId?: string, limit: number = 50): Promise<any[]> {
    const query: any = {
      privacy: RoomPrivacy.PUBLIC,
      type: RoomType.GROUP,
      isActive: true,
    };

    const rooms = await this.roomModel
      .find(query)
      .populate('createdBy', 'name username email')
      .populate({
        path: 'lastMessage',
        populate: {
          path: 'senderId',
          select: 'name username email',
        },
      })
      .sort({ lastActivity: -1 })
      .limit(limit)
      .exec();

    // If userId is provided, enrich with user's membership status
    if (userId) {
      const enrichedRooms = await Promise.all(
        rooms.map(async (room) => {
          const isMember = await this.isMember(room._id.toString(), userId);
          const participantCount = await this.participantsService.getRoomParticipants(
            room._id.toString(),
            true,
          );

          return {
            _id: room._id,
            name: room.name,
            description: room.description,
            type: room.type,
            privacy: room.privacy,
            createdBy: room.createdBy,
            lastMessage: room.lastMessage,
            lastActivity: room.lastActivity,
            memberCount: participantCount.length,
            isMember,
          };
        }),
      );
      return enrichedRooms;
    }

    // Return simplified version without user-specific data
    return rooms.map((room) => ({
      _id: room._id,
      name: room.name,
      description: room.description,
      type: room.type,
      privacy: room.privacy,
      createdBy: room.createdBy,
      lastMessage: room.lastMessage,
      lastActivity: room.lastActivity,
    }));
  }

  async updateLastMessage(
    roomId: string,
    messageId: string,
  ): Promise<void> {
    await this.roomModel.findByIdAndUpdate(roomId, {
      lastMessage: new Types.ObjectId(messageId),
      lastActivity: new Date(),
    });
  }

  async isMember(roomId: string, userId: string): Promise<boolean> {
    return this.participantsService.isParticipant(roomId, userId);
  }

  async updateRoomSettings(
    roomId: string,
    userId: string,
    settings: Partial<any>,
  ): Promise<RoomDocument> {
    const room = await this.roomModel.findById(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Check permission to edit room settings
    const canEdit = await this.canEditRoomInfo(roomId, userId);
    if (!canEdit) {
      throw new ForbiddenException('You do not have permission to edit room settings');
    }

    // Update settings
    if (!room.settings) {
      room.settings = {} as any;
    }

    Object.keys(settings).forEach(key => {
      if (settings[key] !== undefined) {
        (room.settings as any)[key] = settings[key];
      }
    });

    return room.save();
  }

  async canSendMessage(roomId: string, userId: string): Promise<boolean> {
    const room = await this.roomModel.findById(roomId);
    if (!room) return false;

    const permission = room.settings?.whoCanSendMessages || MessagePermission.ALL;

    if (permission === MessagePermission.ALL) {
      return this.isMember(roomId, userId);
    }

    if (permission === MessagePermission.ADMIN_ONLY) {
      const isCreator = room.createdBy.equals(new Types.ObjectId(userId));
      const isAdmin = await this.participantsService.isAdmin(roomId, userId);
      return isCreator || isAdmin;
    }

    return false;
  }

  async canAddMember(roomId: string, userId: string): Promise<boolean> {
    const room = await this.roomModel.findById(roomId);
    if (!room) return false;

    const permission = room.settings?.whoCanAddMembers || MemberManagePermission.ADMIN_ONLY;
    const isCreator = room.createdBy.equals(new Types.ObjectId(userId));

    if (permission === MemberManagePermission.CREATOR_ONLY) {
      return isCreator;
    }

    if (permission === MemberManagePermission.ADMIN_ONLY) {
      const isAdmin = await this.participantsService.isAdmin(roomId, userId);
      return isCreator || isAdmin;
    }

    if (permission === MemberManagePermission.ALL) {
      return this.isMember(roomId, userId);
    }

    return false;
  }

  async canRemoveMember(roomId: string, userId: string): Promise<boolean> {
    const room = await this.roomModel.findById(roomId);
    if (!room) return false;

    const permission = room.settings?.whoCanRemoveMembers || MemberManagePermission.ADMIN_ONLY;
    const isCreator = room.createdBy.equals(new Types.ObjectId(userId));

    if (permission === MemberManagePermission.CREATOR_ONLY) {
      return isCreator;
    }

    if (permission === MemberManagePermission.ADMIN_ONLY) {
      const isAdmin = await this.participantsService.isAdmin(roomId, userId);
      return isCreator || isAdmin;
    }

    if (permission === MemberManagePermission.ALL) {
      return this.isMember(roomId, userId);
    }

    return false;
  }

  async canEditRoomInfo(roomId: string, userId: string): Promise<boolean> {
    const room = await this.roomModel.findById(roomId);
    if (!room) return false;

    const permission = room.settings?.whoCanEditRoomInfo || EditInfoPermission.ADMIN_ONLY;
    const isCreator = room.createdBy.equals(new Types.ObjectId(userId));

    if (permission === EditInfoPermission.CREATOR_ONLY) {
      return isCreator;
    }

    if (permission === EditInfoPermission.ADMIN_ONLY) {
      const isAdmin = await this.participantsService.isAdmin(roomId, userId);
      return isCreator || isAdmin;
    }

    return false;
  }

  async canDeleteMessage(
    roomId: string,
    userId: string,
    messageOwnerId: string,
  ): Promise<boolean> {
    const room = await this.roomModel.findById(roomId);
    if (!room) return false;

    const permission = room.settings?.deleteMessagePermission || DeleteMessagePermission.ADMIN_CAN_DELETE_ALL;
    const isCreator = room.createdBy.equals(new Types.ObjectId(userId));
    const isOwner = userId === messageOwnerId;

    if (permission === DeleteMessagePermission.OWN_ONLY) {
      return isOwner;
    }

    if (permission === DeleteMessagePermission.ADMIN_CAN_DELETE_ALL) {
      if (isOwner) return true;
      const isAdmin = await this.participantsService.isAdmin(roomId, userId);
      return isCreator || isAdmin;
    }

    return false;
  }

  async getRoomSettings(roomId: string): Promise<any> {
    const room = await this.roomModel.findById(roomId).select('settings');
    if (!room) {
      throw new NotFoundException('Room not found');
    }
    return room.settings || {};
  }

  /**
   * Find room by ID (used by guards)
   */
  async findById(roomId: string): Promise<RoomDocument | null> {
    return this.roomModel.findById(roomId).exec();
  }

  private async findPrivateRoom(
    userId1: string,
    userId2: string,
  ): Promise<RoomDocument | null> {
    const user1ObjectId = new Types.ObjectId(userId1);
    const user2ObjectId = new Types.ObjectId(userId2);

    return this.roomModel.findOne({
      type: RoomType.PRIVATE,
      members: { $all: [user1ObjectId, user2ObjectId] },
      isActive: true,
    });
  }
}
