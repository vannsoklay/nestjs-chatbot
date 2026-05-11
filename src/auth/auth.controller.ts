import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ResponseMessage('User registered successfully')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({
    status: 201,
    description: 'User successfully registered',
    schema: {
      example: {
        status: true,
        data: {
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          user: {
            id: '65abc123...',
            name: 'John Doe',
            username: 'johndoe',
            email: 'user@example.com',
          },
        },
        message: 'User registered successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 409, 
    description: 'Email already exists',
    schema: {
      example: {
        status: false,
        message: 'Email already exists',
      },
    },
  })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ResponseMessage('Login successful')
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: 200,
    description: 'User successfully logged in',
    schema: {
      example: {
        status: true,
        data: {
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          user: {
            id: '65abc123...',
            name: 'John Doe',
            username: 'johndoe',
            email: 'user@example.com',
            isOnline: false,
            lastSeen: '2026-02-07T10:30:00.000Z',
          },
        },
        message: 'Login successful',
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Invalid credentials',
    schema: {
      example: {
        status: false,
        message: 'Invalid credentials',
      },
    },
  })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ResponseMessage('Profile retrieved successfully')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved',
    schema: {
      example: {
        status: true,
        data: {
          _id: '65abc123...',
          name: 'John Doe',
          username: 'johndoe',
          email: 'user@example.com',
          isOnline: true,
          lastSeen: '2026-02-07T10:30:00.000Z',
          createdAt: '2026-02-07T09:00:00.000Z',
        },
        message: 'Profile retrieved successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized',
    schema: {
      example: {
        status: false,
        message: 'Unauthorized',
      },
    },
  })
  async getProfile(@Request() req) {
    return this.authService.validateUser(req.user.userId);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ResponseMessage('Logout successful')
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: 200,
    description: 'User successfully logged out',
    schema: {
      example: {
        status: true,
        data: {
          message: 'Logout successful',
          userId: '65abc123...',
        },
        message: 'Logout successful',
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized',
    schema: {
      example: {
        status: false,
        message: 'Unauthorized',
      },
    },
  })
  async logout(@Request() req) {
    // JWT is stateless, so logout is mainly client-side
    // But we can log it or perform cleanup if needed
    return {
      message: 'Logout successful',
      userId: req.user.userId,
    };
  }
}
