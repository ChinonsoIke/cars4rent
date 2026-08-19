jest.mock('../src/repositories/userRepository', () => ({
  findByEmail: jest.fn(),
  findByLicence: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  list: jest.fn(),
}));
jest.mock('../src/adapters/email', () => ({ send: jest.fn().mockResolvedValue({}) }));

const userRepository = require('../src/repositories/userRepository');
const authService = require('../src/services/authService');
const bcrypt = require('bcryptjs');

describe('AuthService login lockout', () => {
  beforeEach(() => jest.clearAllMocks());

  test('rejects login when account is locked', async () => {
    userRepository.findByEmail.mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      passwordHash: 'x',
      lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
      failedLoginAttempts: 5,
    });
    await expect(authService.login('a@b.com', 'secret')).rejects.toMatchObject({ status: 423 });
  });

  test('locks after the fifth failed attempt', async () => {
    const hash = await bcrypt.hash('correct', 10);
    userRepository.findByEmail.mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      passwordHash: hash,
      lockedUntil: null,
      failedLoginAttempts: 4,
      isVerified: true,
    });
    userRepository.update.mockResolvedValue({});
    await expect(authService.login('a@b.com', 'wrong')).rejects.toMatchObject({ status: 423 });
    expect(userRepository.update).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ failedLoginAttempts: 5, lockedUntil: expect.any(Date) })
    );
  });
});
