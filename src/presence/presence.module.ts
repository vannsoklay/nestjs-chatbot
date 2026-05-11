import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { PresenceService } from './presence.service';
import { PresenceProcessor } from './presence.processor';

@Module({
  imports: [
    BullModule.registerQueueAsync({
      name: 'presence',
      useFactory: (configService: ConfigService) => {
        const connection: any = {
          host: configService.get<string>('REDIS_HOST') || 'localhost',
          port: configService.get<number>('REDIS_PORT') || 6379,
        };

        // Add password if provided
        const password = configService.get<string>('REDIS_PASSWORD');
        if (password) {
          connection.password = password;
        }

        return { connection };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [PresenceService, PresenceProcessor],
  exports: [PresenceService],
})
export class PresenceModule {}
