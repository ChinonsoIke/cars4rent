const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userRepository = require('../repositories/userRepository');
const email = require('../adapters/email');
const { AppError } = require('../utils/errors');
const { publicUser } = require('../utils/helpers');

const LOCK_MS = 15 * 60 * 1000;

function sign(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

class AuthService {
  async register(payload) {
    const emailAddr = String(payload.email || '').trim().toLowerCase();
    const password = payload.password || '';
    if (!emailAddr || !payload.firstName || !payload.lastName || !payload.driversLicenceNumber) {
      throw new AppError(400, 'First name, last name, email, and driver licence are required');
    }
    if (password.length < 8) {
      throw new AppError(400, 'Password must be at least 8 characters');
    }
    if (await userRepository.findByEmail(emailAddr)) {
      throw new AppError(409, 'An account with this email already exists');
    }
    if (await userRepository.findByLicence(payload.driversLicenceNumber)) {
      throw new AppError(409, 'An account with this driver licence already exists');
    }

    const verificationToken = crypto.randomBytes(24).toString('hex');
    const user = await userRepository.create({
      email: emailAddr,
      passwordHash: await bcrypt.hash(password, 10),
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone || null,
      dateOfBirth: payload.dateOfBirth ? new Date(payload.dateOfBirth) : null,
      driversLicenceNumber: payload.driversLicenceNumber,
      licenceExpiry: payload.licenceExpiry ? new Date(payload.licenceExpiry) : null,
      role: 'CUSTOMER',
      isVerified: env.skipEmailVerify,
      verificationToken: env.skipEmailVerify ? null : verificationToken,
    });

    const verifyUrl = `http://localhost:5173/verify?token=${verificationToken}`;
    await email.send({
      to: user.email,
      subject: 'Verify your Cars4Rent account',
      body: `Welcome ${user.firstName}. Confirm your email: ${verifyUrl}`,
      meta: { verificationToken },
    });

    return {
      user: publicUser(user),
      message: env.skipEmailVerify
        ? 'Account created. You can sign in now.'
        : 'Account created. Check your email to verify before signing in.',
      verificationToken: env.skipEmailVerify ? undefined : verificationToken,
    };
  }

  async verifyEmail(token) {
    const users = await userRepository.list();
    const user = users.find((u) => u.verificationToken === token);
    if (!user) throw new AppError(400, 'Invalid or expired verification token');
    const updated = await userRepository.update(user.id, {
      isVerified: true,
      verificationToken: null,
    });
    return publicUser(updated);
  }

  async login(emailAddr, password) {
    const user = await userRepository.findByEmail(String(emailAddr || '').trim().toLowerCase());
    if (!user) throw new AppError(401, 'Invalid email or password');

    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      throw new AppError(423, 'Account is locked. Try again in 15 minutes.');
    }

    const ok = await bcrypt.compare(password || '', user.passwordHash);
    if (!ok) {
      const attempts = user.failedLoginAttempts + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + LOCK_MS) : null;
      await userRepository.update(user.id, {
        failedLoginAttempts: attempts,
        lockedUntil,
      });
      if (lockedUntil) {
        throw new AppError(423, 'Account locked after 5 failed attempts. Try again in 15 minutes.');
      }
      throw new AppError(401, 'Invalid email or password');
    }

    if (!user.isVerified) {
      throw new AppError(403, 'Please verify your email before signing in');
    }

    await userRepository.update(user.id, { failedLoginAttempts: 0, lockedUntil: null });
    return { token: sign(user), user: publicUser(user) };
  }

  async me(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'User not found');
    return publicUser(user);
  }
}

module.exports = new AuthService();
