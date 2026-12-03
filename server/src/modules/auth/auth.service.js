const bcrypt = require('bcrypt');
const prisma = require('../../config/prisma');
const { signToken } = require('../../utils/jwt');
const { ConflictError, UnauthorizedError, ForbiddenError } = require('../../utils/ApiError');

const SALT_ROUNDS = 10;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isBlocked: user.isBlocked,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function register({ name, email, password, phone }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone,
      role: 'customer',
      cart: { create: {} },
    },
  });

  const token = signToken({ sub: user.id, role: user.role });
  return { user: sanitizeUser(user), token };
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (user.isBlocked) {
    throw new ForbiddenError('Your account has been blocked. Please contact support.', 'ACCOUNT_BLOCKED');
  }

  const token = signToken({ sub: user.id, role: user.role });
  return { user: sanitizeUser(user), token };
}

module.exports = {
  register,
  login,
  sanitizeUser,
};
