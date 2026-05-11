import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';

export interface OnlineUser {
  userId: string;
  email: string;
  socketId: string;
  connectedAt: Date;
}

@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);
  private readonly ONLINE_USERS_KEY = 'presence:online';
  private readonly USER_SOCKETS_PREFIX = 'presence:user:';

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectQueue('presence') private readonly presenceQueue: Queue,
  ) {}

  async setUserOnline(
    userId: string,
    email: string,
    socketId: string,
  ): Promise<OnlineUser> {
    const user: OnlineUser = {
      userId,
      email,
      socketId,
      connectedAt: new Date(),
    };

    // Store user data in Redis hash
    await this.redis.hset(
      this.ONLINE_USERS_KEY,
      socketId,
      JSON.stringify(user),
    );

    // Add socket to user's socket set (for multi-device support)
    await this.redis.sadd(`${this.USER_SOCKETS_PREFIX}${userId}`, socketId);

    // Queue job for additional processing
    await this.presenceQueue.add('user-connected', {
      userId,
      email,
      socketId,
      timestamp: new Date(),
    });

    this.logger.log(`User online: ${email} (${socketId})`);
    return user;
  }

  async setUserOffline(socketId: string): Promise<OnlineUser | null> {
    // Get user data before removing
    const userData = await this.redis.hget(this.ONLINE_USERS_KEY, socketId);
    
    if (!userData) {
      return null;
    }

    const user: OnlineUser = JSON.parse(userData);

    // Remove from online users
    await this.redis.hdel(this.ONLINE_USERS_KEY, socketId);

    // Remove socket from user's socket set
    await this.redis.srem(`${this.USER_SOCKETS_PREFIX}${user.userId}`, socketId);

    // Check if user has other active sockets
    const remainingSockets = await this.redis.scard(
      `${this.USER_SOCKETS_PREFIX}${user.userId}`,
    );

    // Queue job for additional processing
    await this.presenceQueue.add('user-disconnected', {
      userId: user.userId,
      email: user.email,
      socketId,
      hasOtherDevices: remainingSockets > 0,
      timestamp: new Date(),
    });

    this.logger.log(
      `User offline: ${user.email} (${socketId}) - Other devices: ${remainingSockets}`,
    );
    return user;
  }

  async getOnlineUsers(): Promise<OnlineUser[]> {
    const usersData = await this.redis.hgetall(this.ONLINE_USERS_KEY);
    return Object.values(usersData).map((data) => JSON.parse(data));
  }

  async getUserBySocketId(socketId: string): Promise<OnlineUser | null> {
    const userData = await this.redis.hget(this.ONLINE_USERS_KEY, socketId);
    return userData ? JSON.parse(userData) : null;
  }

  async isUserOnline(userId: string): Promise<boolean> {
    const sockets = await this.redis.scard(`${this.USER_SOCKETS_PREFIX}${userId}`);
    return sockets > 0;
  }

  async getUserSocketCount(userId: string): Promise<number> {
    return await this.redis.scard(`${this.USER_SOCKETS_PREFIX}${userId}`);
  }

  async updateHeartbeat(socketId: string): Promise<void> {
    const user = await this.getUserBySocketId(socketId);
    if (user) {
      await this.presenceQueue.add('heartbeat', {
        userId: user.userId,
        socketId,
        timestamp: new Date(),
      });
    }
  }
}
