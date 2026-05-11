import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { Room, RoomSchema } from './schemas/room.schema';
import { RoomPermissionGuard } from './guards/room-permission.guard';
import { ParticipantsModule } from '../participants/participants.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Room.name, schema: RoomSchema },
    ]),
    forwardRef(() => ParticipantsModule),
  ],
  controllers: [RoomsController],
  providers: [RoomsService, RoomPermissionGuard],
  exports: [RoomsService, RoomPermissionGuard],
})
export class RoomsModule {}
