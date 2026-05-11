import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('presence')
export class PresenceProcessor extends WorkerHost {
  private readonly logger = new Logger(PresenceProcessor.name);

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing job: ${job.name} with data:`, job.data);

    switch (job.name) {
      case 'user-connected':
        return this.handleUserConnected(job.data);
      case 'user-disconnected':
        return this.handleUserDisconnected(job.data);
      case 'heartbeat':
        return this.handleHeartbeat(job.data);
      default:
        this.logger.warn(`Unknown job type: ${job.name}`);
    }
  }

  private async handleUserConnected(data: any) {
    this.logger.log(`User connected: ${data.email} (Socket: ${data.socketId})`);
    // Additional logic for user connection (e.g., analytics, notifications)
    return { status: 'connected', ...data };
  }

  private async handleUserDisconnected(data: any) {
    this.logger.log(`User disconnected: ${data.email} (Socket: ${data.socketId})`);
    // Additional logic for user disconnection (e.g., cleanup, notifications)
    return { status: 'disconnected', ...data };
  }

  private async handleHeartbeat(data: any) {
    this.logger.debug(`Heartbeat from user: ${data.userId}`);
    return { status: 'alive', timestamp: new Date() };
  }
}
