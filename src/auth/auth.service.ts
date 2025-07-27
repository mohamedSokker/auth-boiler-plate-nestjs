import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import * as z from 'zod';
import * as argon from 'argon2';
import { Request, Response } from 'express';

import { PrismadbService } from '../prismadb/prismadb.service';
import { LoginSchema, SignUpSchema } from './schema';
import { ConfigService } from '@nestjs/config';

@Injectable({})
export class AuthService {
  constructor(
    private db: PrismadbService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}
  // Method to set cookies from service
  setAuthCookies(res: Response, access_token: string, refresh_token?: string) {
    res.cookie('access_token', access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' ? true : false,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 15 * 60 * 1000,
      path: '/',
    });

    if (refresh_token) {
      res.cookie('refresh_token', refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production' ? true : false,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000,
        path: '/',
      });
    }
  }

  clearAuthCookies(res: Response) {
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
  }

  async login(dto: z.infer<typeof LoginSchema>, res: Response) {
    const validated = LoginSchema.safeParse(dto);
    if (!validated.success) return { error: 'Invalid Fields', statusCode: 400 };
    const { email, password } = validated.data;

    const user = await this.db.user.findUnique({ where: { email: email } });

    if (!user) return { error: 'Credentials incorrect', statusCode: 400 };

    const pwMatched = await argon.verify(user.password, password);

    if (!pwMatched) return { error: 'Credentials incorrect', statusCode: 400 };

    const access_token = (await this.signAccessToken(user.id, user.email))
      .access_token;

    const refresh_token = (await this.signRefreshToken(user.id, user.email))
      .refresh_token;

    this.setAuthCookies(res, access_token, refresh_token);

    return {
      success: 'Successfully loggedin',
      token: access_token,
      refresh_token: refresh_token,
      user: { id: user.id, email: user.email, name: user.name },
      statusCode: 200,
    };
  }

  async refresh(req: Request) {
    const cookies = req?.cookies;
    if (!cookies?.refresh_token)
      return { error: 'Failed because no cookie', statusCode: 401 };

    const refresh_token = cookies?.refresh_token;
    const refresh_token_secret = this.config.get('REFRESH_TOKEN_SECRET');

    try {
      const payload = await this.jwt.verifyAsync(refresh_token, {
        secret: refresh_token_secret,
      });

      const user = await this.db.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user) {
        return { error: 'Credentials incorrect' };
      }

      const new_access_token = (await this.signAccessToken(user.id, user.email))
        .access_token;

      return {
        success: 'Tokens refreshed successfully',
        token: new_access_token,
        refresh_token: refresh_token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        statusCode: 200,
      };
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return { error: 'Refresh token expired', statusCode: 401 };
      }

      if (error.name === 'JsonWebTokenError') {
        return { error: 'Invalid refresh token', statusCode: 401 };
      }

      return { error: 'Failed to refresh token', statusCode: 401 };
    }
  }

  async signup(dto: z.infer<typeof SignUpSchema>) {
    const validated = SignUpSchema.safeParse(dto);
    if (!validated.success) return { error: 'Invalid Fields', statusCode: 400 };
    const { email, name, password } = validated.data;
    const hashesPawword = await argon.hash(password);

    const existingUser = await this.db.user.findUnique({
      where: { email: email },
    });

    if (existingUser) return { error: 'Email already exists', statusCode: 400 };

    const user = await this.db.user.create({
      data: { name: name, password: hashesPawword, email: email },
    });

    return {
      success: 'User has been created',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        statusCode: 201,
      },
    };
  }

  async signAccessToken(
    userId: string,
    email: string,
  ): Promise<{ access_token: string }> {
    const payload = { sub: userId, email };
    const access_token_secret = this.config.get('ACCESS_TOKEN_SECRET');

    const token = await this.jwt.signAsync(payload, {
      expiresIn: '15m',
      secret: access_token_secret,
    });

    return {
      access_token: token,
    };
  }

  async signRefreshToken(
    userId: string,
    email: string,
  ): Promise<{ refresh_token: string }> {
    const payload = { sub: userId, email };
    const refresh_token_secret = this.config.get('REFRESH_TOKEN_SECRET');

    const token = await this.jwt.signAsync(payload, {
      expiresIn: '1d',
      secret: refresh_token_secret,
    });

    return {
      refresh_token: token,
    };
  }
}
