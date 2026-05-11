import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MessagesService } from './messages.service';
import { MessagesController, MessageActionsController } from './messages.controller';
import { Message, MessageSchema } from './schemas/message.schema';
import { RoomsModule } from '../rooms/rooms.module';
import { ParticipantsModule } from '../participants/participants.module';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Message.name, schema: MessageSchema },
    ]),
    RoomsModule,
    ParticipantsModule,
    forwardRef(() => ChatModule),
  ],
  controllers: [MessagesController, MessageActionsController],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
