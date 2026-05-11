import { IsString, IsEnum, IsArray, IsOptional, MinLength, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { 
  RoomType, 
  RoomPrivacy,
  MessagePermission, 
  MemberManagePermission, 
  EditInfoPermission, 
  DeleteMessagePermission 
} from '../schemas/room.schema';

export class CreateRoomDto {
  @ApiProperty({
    example: 'My Chat Room',
    description: 'Name of the room',
  })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    example: 'A room for general discussions',
    description: 'Description of the room (recommended for public rooms)',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    example: 'group',
    enum: RoomType,
    description: 'Type of room: private (1-1) or group',
    required: false,
  })
  @IsEnum(RoomType)
  @IsOptional()
  type?: RoomType;

  @ApiProperty({
    example: 'PRIVATE',
    enum: RoomPrivacy,
    description: 'Privacy level: PRIVATE (invite-only) or PUBLIC (anyone can join)',
    required: false,
  })
  @IsEnum(RoomPrivacy)
  @IsOptional()
  privacy?: RoomPrivacy;

  @ApiProperty({
    example: ['65abc123...', '65def456...'],
    description: 'Array of user IDs to add as members',
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  memberIds?: string[];
}

export class JoinRoomDto {
  @ApiProperty({
    example: '65xyz789...',
    description: 'Room ID to join',
  })
  @IsString()
  roomId: string;
}

export class UpdateRoomDto {
  @ApiProperty({
    example: 'Updated Room Name',
    description: 'New name for the room',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(1)
  name?: string;

  @ApiProperty({
    example: 'Updated room description',
    description: 'New description for the room',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    example: 'PUBLIC',
    enum: RoomPrivacy,
    description: 'Privacy level: PRIVATE or PUBLIC',
    required: false,
  })
  @IsEnum(RoomPrivacy)
  @IsOptional()
  privacy?: RoomPrivacy;
}

export class UpdateRoomSettingsDto {
  @ApiProperty({
    example: 'ALL',
    enum: MessagePermission,
    description: 'Who can send messages in the room',
    required: false,
  })
  @IsEnum(MessagePermission)
  @IsOptional()
  whoCanSendMessages?: MessagePermission;

  @ApiProperty({
    example: 'ADMIN_ONLY',
    enum: MemberManagePermission,
    description: 'Who can add members to the room',
    required: false,
  })
  @IsEnum(MemberManagePermission)
  @IsOptional()
  whoCanAddMembers?: MemberManagePermission;

  @ApiProperty({
    example: 'ADMIN_ONLY',
    enum: MemberManagePermission,
    description: 'Who can remove members from the room',
    required: false,
  })
  @IsEnum(MemberManagePermission)
  @IsOptional()
  whoCanRemoveMembers?: MemberManagePermission;

  @ApiProperty({
    example: 'ADMIN_ONLY',
    enum: EditInfoPermission,
    description: 'Who can edit room information',
    required: false,
  })
  @IsEnum(EditInfoPermission)
  @IsOptional()
  whoCanEditRoomInfo?: EditInfoPermission;

  @ApiProperty({
    example: 'ADMIN_CAN_DELETE_ALL',
    enum: DeleteMessagePermission,
    description: 'Message deletion permissions',
    required: false,
  })
  @IsEnum(DeleteMessagePermission)
  @IsOptional()
  deleteMessagePermission?: DeleteMessagePermission;

  @ApiProperty({
    example: true,
    description: 'Allow file sharing in the room',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  allowFileSharing?: boolean;

  @ApiProperty({
    example: true,
    description: 'Allow media (images, videos) in the room',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  allowMedia?: boolean;

  @ApiProperty({
    example: true,
    description: 'Allow links in messages',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  allowLinks?: boolean;
}
