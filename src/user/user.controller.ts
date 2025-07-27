import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { User } from '@prisma/client';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { JwtGuard } from '../auth/guard';
import { GetUser } from '..//auth/decorator';

@ApiTags('User')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('user')
export class UserController {
  @Get('me')
  @ApiOperation({ summary: 'Get current logged-in user info' })
  @ApiResponse({
    status: 200,
    description: 'Returns current user',
    schema: {
      example: {
        id: 'clxyz...',
        email: 'user@example.com',
        name: 'John Doe',
        createdAt: '2025-07-26T18:00:00.000Z',
        updatedAt: '2025-07-26T18:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getMe(@GetUser('') user: User) {
    return user;
  }
}
