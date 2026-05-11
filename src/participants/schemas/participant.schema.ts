import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ParticipantDocument = Participant & Document;

export enum ParticipantRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

export enum InviteStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
}

@Schema({ timestamps: true })
export class Participant {
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true, index: true })
  roomId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: String, enum: ParticipantRole, default: ParticipantRole.MEMBER })
  role: ParticipantRole;

  @Prop({ type: String, enum: InviteStatus, default: InviteStatus.ACCEPTED })
  inviteStatus: InviteStatus;

  @Prop({ type: Types.ObjectId, ref: 'Message', default: null })
  lastSeenMessageId: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  lastSeenAt: Date | null;

  @Prop({ type: Number, default: 0 })
  unreadCount: number;

  @Prop({ type: Date, default: Date.now })
  joinedAt: Date;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isMuted: boolean;

  @Prop({ type: Date, default: null })
  leftAt: Date | null;
}

export const ParticipantSchema = SchemaFactory.createForClass(Participant);

// Compound index for quick lookups
ParticipantSchema.index({ roomId: 1, userId: 1 }, { unique: true });
ParticipantSchema.index({ userId: 1, isActive: 1 });
ParticipantSchema.index({ roomId: 1, isActive: 1 });
