import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../db/prisma';
import redis from '../db/redis';
import { createAppError } from '../middleware/errorHandler';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh_secret';
const JWT_EXPIRY = process.env.JWT_EXPIRY || '15m';
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';
const SALT_ROUNDS = 12;

function generateTokens(userId: string, email: string) {
  const accessToken = jwt.sign({ userId, email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRY,
  } as jwt.SignOptions);

  const refreshToken = jwt.sign({ userId, email }, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRY,
  } as jwt.SignOptions);

  return { accessToken, refreshToken };
}

export async function register(email: string, fullName: string, password: string, phone?: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw createAppError('Email already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email,
      full_name: fullName,
      password_hash: passwordHash,
      phone: phone || null,
    },
    select: {
      user_id: true,
      email: true,
      full_name: true,
      created_at: true,
    },
  });

  const tokens = generateTokens(user.user_id, user.email);

  // Store refresh token in Redis with 7-day TTL
  await redis.setex(`refresh:${user.user_id}`, 7 * 24 * 3600, tokens.refreshToken);

  return { user, ...tokens };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      user_id: true,
      email: true,
      full_name: true,
      password_hash: true,
    },
  });

  if (!user) {
    throw createAppError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw createAppError('Invalid email or password', 401);
  }

  const tokens = generateTokens(user.user_id, user.email);
  await redis.setex(`refresh:${user.user_id}`, 7 * 24 * 3600, tokens.refreshToken);

  return {
    user: {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
    },
    ...tokens,
  };
}

export async function refreshTokens(refreshToken: string) {
  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as {
      userId: string;
      email: string;
    };

    // Verify token is in Redis (not revoked)
    const storedToken = await redis.get(`refresh:${decoded.userId}`);
    if (!storedToken || storedToken !== refreshToken) {
      throw createAppError('Refresh token revoked', 401);
    }

    const tokens = generateTokens(decoded.userId, decoded.email);
    await redis.setex(`refresh:${decoded.userId}`, 7 * 24 * 3600, tokens.refreshToken);

    return tokens;
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      throw createAppError('Invalid refresh token', 401);
    }
    throw err;
  }
}

export async function logout(userId: string) {
  await redis.del(`refresh:${userId}`);
}
