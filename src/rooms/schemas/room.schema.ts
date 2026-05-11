import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RoomDocument = Room & Document;

export enum RoomType {
  PRIVATE = 'private', // 1-1 chat
  GROUP = 'group',     // Group chat
}

export enum RoomPrivacy {
  PRIVATE = 'PRIVATE',   // Invite-only, not listed publicly
  PUBLIC = 'PUBLIC',     // Listed publicly, anyone can join
}

export enum MessagePermission {
  ALL = 'ALL',              // All members can send messages
  ADMIN_ONLY = 'ADMIN_ONLY', // Only admins can send messages
}

export enum MemberManagePermission {
  ALL = 'ALL',                // All members can add others
  ADMIN_ONLY = 'ADMIN_ONLY',   // Only admins can add members
  CREATOR_ONLY = 'CREATOR_ONLY', // Only creator can add members
}

export enum EditInfoPermission {
  ADMIN_ONLY = 'ADMIN_ONLY',   // Only admins can edit
  CREATOR_ONLY = 'CREATOR_ONLY', // Only creator can edit
}

export enum DeleteMessagePermission {
  OWN_ONLY = 'OWN_ONLY',       // Users can only delete their own messages
  ADMIN_CAN_DELETE_ALL = 'ADMIN_CAN_DELETE_ALL', // Admins can delete any message
}

@Schema()
export class RoomSettings {
  @Prop({ type: String, enum: MessagePermission, default: MessagePermission.ALL })
  whoCanSendMessages: MessagePermission;

  @Prop({ type: String, enum: MemberManagePermission, default: MemberManagePermission.ADMIN_ONLY })
  whoCanAddMembers: MemberManagePermission;

  @Prop({ type: String, enum: MemberManagePermission, default: MemberManagePermission.ADMIN_ONLY })
  whoCanRemoveMembers: MemberManagePermission;

  @Prop({ type: String, enum: EditInfoPermission, default: EditInfoPermission.ADMIN_ONLY })
  whoCanEditRoomInfo: EditInfoPermission;

  @Prop({ type: String, enum: DeleteMessagePermission, default: DeleteMessagePermission.ADMIN_CAN_DELETE_ALL })
  deleteMessagePermission: DeleteMessagePermission;

  @Prop({ type: Boolean, default: true })
  allowFileSharing: boolean;

  @Prop({ type: Boolean, default: true })
  allowMedia: boolean;

  @Prop({ type: Boolean, default: true })
  allowLinks: boolean;
}

export const RoomSettingsSchema = SchemaFactory.createForClass(RoomSettings);

@Schema({ timestamps: true })
export class Room {
  @Prop({ required: true })
  name: string;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: String, enum: RoomType, default: RoomType.GROUP })
  type: RoomType;

  @Prop({ type: String, enum: RoomPrivacy, default: RoomPrivacy.PRIVATE })
  privacy: RoomPrivacy;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  members: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: RoomSettingsSchema, default: () => ({}) })
  settings: RoomSettings;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Message' })
  lastMessage: Types.ObjectId;

  @Prop({ type: Date })
  lastActivity: Date;
}

export const RoomSchema = SchemaFactory.createForClass(Room);

// Index for faster queries
RoomSchema.index({ members: 1 });
RoomSchema.index({ createdBy: 1 });
RoomSchema.index({ type: 1 });
RoomSchema.index({ privacy: 1 });
RoomSchema.index({ privacy: 1, isActive: 1 });
