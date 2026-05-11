import {
    Controller,
    Get,
    Post,
    Patch,
    Body,
    Param,
    UseGuards,
    Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { CreateRoomDto, UpdateRoomDto, UpdateRoomSettingsDto } from './dto/room.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoomPermissionGuard, RoomPermission } from './guards/room-permission.guard';
import { RequireRoomPermission } from './decorators/require-room-permission.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('rooms')
@ApiBearerAuth('JWT-auth')
@Controller('rooms')
@UseGuards(JwtAuthGuard)
export class RoomsController {
    constructor(
        private readonly roomsService: RoomsService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a new room' })
    @ApiResponse({ status: 201, description: 'Room created successfully' })
    async createRoom(@Request() req, @Body() createRoomDto: CreateRoomDto) {
        const userId = req.user.userId;
        return this.roomsService.createRoom(
            createRoomDto.name,
            createRoomDto.type,
            userId,
            createRoomDto.memberIds || [],
            createRoomDto.description,
            createRoomDto.privacy,
        );
    }

    @Get()
    @ResponseMessage('Rooms retrieved successfully')
    @ApiOperation({ summary: 'Get all rooms for current user (simple)' })
    @ApiResponse({
        status: 200,
        description: 'List of rooms',
        schema: {
            example: {
                status: true,
                data: [],
                message: 'Rooms retrieved successfully',
            },
        },
    })
    async getRooms(@Request() req) {
        const userId = req.user.userId;
        return this.roomsService.getRoomsByUser(userId);
    }

    @Get('public')
    @ResponseMessage('Public rooms retrieved successfully')
    @ApiOperation({ summary: 'Get list of public rooms that anyone can join' })
    @ApiResponse({ 
        status: 200, 
        description: 'List of public rooms',
        schema: {
            example: {
                status: true,
                data: [
                    {
                        _id: '65room123...',
                        name: 'General Discussion',
                        description: 'A room for general topics',
                        type: 'GROUP',
                        privacy: 'PUBLIC',
                        createdBy: {
                            _id: '65user1...',
                            name: 'John Doe',
                            username: 'johndoe',
                        },
                        lastActivity: '2026-02-09T10:30:00.000Z',
                        memberCount: 45,
                        isMember: false,
                    },
                ],
                message: 'Public rooms retrieved successfully',
            },
        },
    })
    async getPublicRooms(@Request() req) {
        const userId = req.user.userId;
        return this.roomsService.getPublicRooms(userId);
    }

    @Get('enhanced')
    @ResponseMessage('Rooms with participant info retrieved successfully')
    @ApiOperation({ 
        summary: 'Get all rooms with participant-specific info (last seen, unseen participants, etc.)' 
    })
    @ApiResponse({ 
        status: 200, 
        description: 'List of rooms with enhanced participant information',
        schema: {
            example: {
                status: true,
                data: [
                    {
                        _id: '65abc123...',
                        name: 'Room Name',
                        type: 'GROUP',
                        lastMessage: {
                            _id: '65def456...',
                            content: 'Hello!',
                            sender: {
                                _id: '65user1...',
                                name: 'John Doe',
                                username: 'johndoe',
                            },
                        },
                        participantInfo: {
                            role: 'MEMBER',
                            joinedAt: '2026-02-01T10:00:00.000Z',
                            lastSeenMessageId: '65def123...',
                            lastSeenAt: '2026-02-08T09:30:00.000Z',
                            isMuted: false,
                            unreadCount: 3,
                        },
                        participants: [
                            {
                                userId: '65user1...',
                                name: 'John Doe',
                                username: 'johndoe',
                                role: 'ADMIN',
                                isOnline: true,
                            },
                        ],
                        lastMessageUnseenBy: [
                            {
                                userId: '65user2...',
                                name: 'Jane Doe',
                                username: 'janedoe',
                            },
                        ],
                        hasUnseenMessages: true,
                    },
                ],
                message: 'Rooms with participant info retrieved successfully',
            },
        },
    })
    async getEnhancedRooms(@Request() req) {
        const userId = req.user.userId;
        return this.roomsService.getRoomsByUserWithMemberInfo(userId);
    }

    @Get(':id')
    @ResponseMessage('Room details retrieved successfully')
    @ApiOperation({ summary: 'Get room details' })
    @ApiResponse({ status: 200, description: 'Room details retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Room not found' })
    @UseGuards(RoomPermissionGuard)
    @RequireRoomPermission(RoomPermission.IS_MEMBER)
    async getRoomDetails(@Param('id') id: string, @Request() req) {
        const userId = req.user.userId;
        return this.roomsService.getRoomDetails(id);
    }

    @Patch(':id')
    @ResponseMessage('Room updated successfully')
    @ApiOperation({ summary: 'Update room details' })
    @ApiResponse({ 
        status: 200, 
        description: 'Room updated successfully',
        schema: {
            example: {
                status: true,
                data: {
                    _id: '65room123...',
                    name: 'Updated Room Name',
                    type: 'GROUP',
                    isActive: true,
                },
                message: 'Room updated successfully',
            },
        },
    })
    @ApiResponse({ status: 400, description: 'Only room creator or admin can update room' })
    @ApiResponse({ status: 404, description: 'Room not found' })
    @UseGuards(RoomPermissionGuard)
    @RequireRoomPermission(RoomPermission.CAN_EDIT_ROOM_INFO)
    async updateRoom(
        @Param('id') id: string,
        @Body() updateRoomDto: UpdateRoomDto,
        @Request() req,
    ) {
        const userId = req.user.userId;
        return this.roomsService.updateRoom(id, userId, updateRoomDto);
    }

    @Post(':id/join')
    @ResponseMessage('Joined room successfully')
    @ApiOperation({ summary: 'Join a room using an invite' })
    @ApiResponse({ 
        status: 200, 
        description: 'Joined room successfully',
        schema: {
            example: {
                status: true,
                data: {
                    _id: '65room123...',
                    name: 'Room Name',
                    type: 'GROUP',
                    members: ['65user1...', '65user2...'],
                },
                message: 'Joined room successfully',
            },
        },
    })
    @ApiResponse({ status: 400, description: 'You do not have an invite to this room' })
    @ApiResponse({ status: 404, description: 'Room not found' })
    async joinRoom(@Param('id') id: string, @Request() req) {
        const userId = req.user.userId;
        return this.roomsService.joinRoom(id, userId);
    }

    @Get(':id/settings')
    @ResponseMessage('Room settings retrieved successfully')
    @ApiOperation({ summary: 'Get room settings and permissions' })
    @ApiResponse({ 
        status: 200, 
        description: 'Room settings',
        schema: {
            example: {
                status: true,
                data: {
                    whoCanSendMessages: 'ALL',
                    whoCanAddMembers: 'ADMIN_ONLY',
                    whoCanRemoveMembers: 'ADMIN_ONLY',
                    whoCanEditRoomInfo: 'ADMIN_ONLY',
                    deleteMessagePermission: 'ADMIN_CAN_DELETE_ALL',
                    allowFileSharing: true,
                    allowMedia: true,
                    allowLinks: true,
                },
                message: 'Room settings retrieved successfully',
            },
        },
    })
    @ApiResponse({ status: 404, description: 'Room not found' })
    @UseGuards(RoomPermissionGuard)
    @RequireRoomPermission(RoomPermission.IS_MEMBER)
    async getRoomSettings(@Param('id') id: string) {
        return this.roomsService.getRoomSettings(id);
    }

    @Patch(':id/settings')
    @ResponseMessage('Room settings updated successfully')
    @ApiOperation({ summary: 'Update room settings and permissions' })
    @ApiResponse({ 
        status: 200, 
        description: 'Room settings updated',
        schema: {
            example: {
                status: true,
                data: {
                    _id: '65room123...',
                    name: 'Room Name',
                    settings: {
                        whoCanSendMessages: 'ADMIN_ONLY',
                        whoCanAddMembers: 'ADMIN_ONLY',
                        allowFileSharing: false,
                    },
                },
                message: 'Room settings updated successfully',
            },
        },
    })
    @ApiResponse({ status: 403, description: 'You do not have permission to edit room settings' })
    @ApiResponse({ status: 404, description: 'Room not found' })
    @UseGuards(RoomPermissionGuard)
    @RequireRoomPermission(RoomPermission.CAN_EDIT_SETTINGS)
    async updateRoomSettings(
        @Param('id') id: string,
        @Body() updateSettingsDto: UpdateRoomSettingsDto,
        @Request() req,
    ) {
        const userId = req.user.userId;
        return this.roomsService.updateRoomSettings(id, userId, updateSettingsDto);
    }
}
