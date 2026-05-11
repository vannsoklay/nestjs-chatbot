import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MessageType } from '../schemas/message.schema';

export class SendMessageDto {
  @ApiProperty({
    example: 'text',
    enum: MessageType,
    description: 'Type of message',
    required: false,
  })
  @IsEnum(MessageType)
  @IsOptional()
  type?: MessageType;

  @ApiProperty({
    example: 'Hello, world!',
    description: 'Message content',
  })
  @IsString()
  content: string;

  @ApiProperty({
    example: '65xyz789...',
    description: 'ID of message being replied to',
    required: false,
  })
  @IsString()
  @IsOptional()
  replyTo?: string;
}

export class EditMessageDto {
  @ApiProperty({
    example: 'Updated message content',
    description: 'New message content',
  })
  @IsString()
  content: string;
}
