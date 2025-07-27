import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';

import * as request from 'supertest';
import { App } from 'supertest/types';
import { z } from 'zod';
import * as cookieParser from 'cookie-parser';

import { AppModule } from './../src/app.module';
import { SignUpSchema, LoginSchema } from '../src/auth/schema';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let server: any;
  let accessToken: string;
  let refreshToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  const signupData = {
    email: 'test3user@gmail.com',
    password: 'a123456_',
    name: 'test3user',
  };

  const loginData = {
    email: 'test1@gmail.com',
    password: 'a123456_',
  };

  it('POST /login - success', async () => {
    const res = await request(app.getHttpServer())
      .post('/login')
      .send(loginData)
      .expect(200);

    expect(res.body).toMatchObject({
      success: 'Successfully loggedin',
      token: expect.any(String),
      refresh_token: expect.any(String),
      user: {
        id: expect.any(String),
        email: loginData.email,
        name: 'test1',
      },
    });

    const cookies = res.headers['set-cookie'];
    expect(cookies).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^access_token=.*HttpOnly/),
        expect.stringMatching(/^refresh_token=.*HttpOnly/),
      ]),
    );
  });

  it('POST /login - missing fields (Zod validation)', async () => {
    const res = await request(app.getHttpServer())
      .post('/login')
      .send({ email: '' })
      .expect(400);

    expect(res.body.error).toBe('Invalid Fields');
  });

  it('POST /login - invalid credentials', async () => {
    const res = await request(app.getHttpServer())
      .post('/login')
      .send({
        email: 'testuser@example.com',
        password: 'wrongpassword',
      })
      .expect(400);

    expect(res.body.error).toBe('Credentials incorrect');
  });

  it('POST /login - non-existent user', async () => {
    const res = await request(app.getHttpServer())
      .post('/login')
      .send({
        email: 'nouser@example.com',
        password: 'whatever',
      })
      .expect(400);

    expect(res.body.error).toBe('Credentials incorrect');
  });

  it('POST /signup - success', async () => {
    const res = await request(server)
      .post('/signup')
      .send(signupData)
      .expect(201);

    expect(res.body).toMatchObject({
      success: 'User has been created',
      user: {
        id: expect.any(String),
        email: signupData.email,
        name: signupData.name,
      },
    });
  });

  // it('POST /signup - duplicate user', async () => {
  //   const res = await request(server)
  //     .post('/signup')
  //     .send(signupData)
  //     .expect(400);

  //   expect(res.body.error).toBe('User already exists');
  // });

  // it('POST /signup - invalid data (Zod)', async () => {
  //   const res = await request(server)
  //     .post('/signup')
  //     .send({ email: 'invalid', password: '' })
  //     .expect(400);

  //   expect(res.body.error).toBe('Invalid Fields');
  // });
});
