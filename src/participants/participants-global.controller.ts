import {
    Controller,
    Get,
    UseGuards,
    Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ParticipantsService } from './participants.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('participants')
@ApiBearerAuth('JWT-auth')
@Controller('participants')
@UseGuards(JwtAuthGuard)
export class ParticipantsGlobalController {
    constructor(private readonly participantsService: ParticipantsService) { }

    @Get('unread-counts')
    @ResponseMessage('All unread counts retrieved')
    @ApiOperation({ summary: 'Get unread message counts for all rooms' })
    @ApiResponse({
        status: 200,
        description: 'List of rooms with unread counts',
        schema: {
            example: {
                status: true,
                data: [
                    {
                        roomId: '65room123...',
                        unreadCount: 5,
                    },
                    {
                        roomId: '65room456...',
                        unreadCount: 2,
                    },
                ],
                message: 'All unread counts retrieved',
            },
        },
    })
    async getAllUnreadCounts(@Request() req) {
        const userId = req.user.userId;
        return this.participantsService.getAllUnreadCounts(userId);
    }

    @Get('invites')
    @ResponseMessage('Pending invites retrieved')
    @ApiOperation({ summary: 'Get all pending room invites for current user' })
    @ApiResponse({
        status: 200,
        description: 'List of pending invites',
        schema: {
            example: {
                status: true,
                data: [
                    {
                        _id: '65participant123...',
                        roomId: {
                            _id: '65room123...',
                            name: 'Project Team',
                            type: 'GROUP',
                            createdBy: {
                                _id: '65user1...',
                                name: 'John Doe',
                                username: 'johndoe',
                                email: 'john@example.com',
                            },
                        },
                        inviteStatus: 'PENDING',
                        role: 'MEMBER',
                    },
                ],
                message: 'Pending invites retrieved',
            },
        },
    })
    async getPendingInvites(@Request() req) {
        const userId = req.user.userId;
        return this.participantsService.getPendingInvites(userId);
    }
}