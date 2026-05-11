import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async create(name: string, email: string, password: string): Promise<UserDocument> {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Generate unique username
    const username = await this.generateUniqueUsername(name);
    
    const user = new this.userModel({
      name,
      username,
      email,
      password: hashedPassword,
    });
    return user.save();
  }

  private async generateUniqueUsername(name: string): Promise<string> {
    // Create base username from name (lowercase, remove spaces, special chars)
    const baseUsername = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 15);
    
    // Try with just the base first
    let username = baseUsername;
    let exists = await this.userModel.findOne({ username }).exec();
    
    // If exists, add random numbers until unique
    let attempts = 0;
    while (exists && attempts < 10) {
      const randomNum = Math.floor(Math.random() * 9999);
      username = `${baseUsername}${randomNum}`;
      exists = await this.userModel.findOne({ username }).exec();
      attempts++;
    }
    
    // If still not unique after 10 attempts, add timestamp
    if (exists) {
      username = `${baseUsername}${Date.now()}`;
    }
    
    return username;
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('-password').exec();
  }

  async getOnlineUsers(): Promise<User[]> {
    return this.userModel.find({ isOnline: true }).select('-password').exec();
  }

  async updateOnlineStatus(
    userId: string,
    isOnline: boolean,
    socketId?: string,
  ): Promise<void> {
    const user = await this.userModel.findById(userId);
    if (!user) return;

    if (isOnline && socketId) {
      // Add socketId if not already present
      if (!user.socketIds.includes(socketId)) {
        user.socketIds.push(socketId);
      }
      user.isOnline = true;
    } else if (!isOnline && socketId) {
      // Remove socketId
      user.socketIds = user.socketIds.filter((id) => id !== socketId);
      // If no more socketIds, set offline
      if (user.socketIds.length === 0) {
        user.isOnline = false;
        user.lastSeen = new Date();
      }
    }

    await user.save();
  }

  async validatePassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }
}
