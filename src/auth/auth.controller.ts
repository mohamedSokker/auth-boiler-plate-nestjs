import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

import * as z from 'zod';
import { Request, Response } from 'express';

import { AuthService } from './auth.service';
import { LoginSchema, SignUpSchema } from './schema';
import { SignupDto, LoginDto } from './dto';

@ApiTags('Auth')
@Controller()
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('signup')
  @ApiOperation({ summary: 'Register new user' })
  @ApiBody({ type: SignupDto })
  @ApiResponse({
    status: 201,
    description: 'Account created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Email already in use or validation error',
  })
  async signup(@Body() dto: z.infer<typeof SignUpSchema>, res: Response) {
    const result = await this.authService.signup(dto);

    if (result.statusCode) {
      res.status(result.statusCode);
      const { statusCode, ...resultWithoutCode } = result;
      return resultWithoutCode;
    }
    return result;
  }

  @Post('login')
  @ApiOperation({ summary: 'Login' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'User logged in and cookies set',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
  })
  async login(
    @Body() dto: z.infer<typeof LoginSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, res);
    if (result.statusCode) {
      res.status(result.statusCode);
      const { statusCode, ...userWithoutCode } = result;
      return userWithoutCode;
    }
    return result;
  }

  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: 200,
    description: 'User logged out and cookies cleared',
  })
  logout(@Res({ passthrough: true }) res: Response) {
    this.authService.clearAuthCookies(res);
    return { message: 'Logged out successfully' };
  }

  @HttpCode(HttpStatus.OK)
  @Get('refresh')
  @ApiOperation({ summary: 'Refresh JWT tokens using refresh token cookie' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Refresh token expired or invalid' })
  async refresh(@Req() req: Request) {
    const result = await this.authService.refresh(req);
    return result;
  }
}
