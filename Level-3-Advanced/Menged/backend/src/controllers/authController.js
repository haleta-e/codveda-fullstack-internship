const bcrypt = require('bcryptjs');
const userQueries = require('../queries/userQueries');
const { isValidEmail } = require('../utils/validators');
const { COOKIE_NAME, signToken, getCookieOptions } = require('../utils/jwt');

const SALT_ROUNDS = 12;

/**
 * Registers a new student or opportunity_provider account.
 * Explicitly blocks self-assignment of the 'admin' role.
 * @route POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, username, email, password, role, organization_name, avatar_style } = req.body;
    const errors = [];

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      errors.push('Full name is required (at least 2 characters).');
    }
    if (username !== undefined && username !== null && String(username).trim() !== '') {
      if (!/^[a-zA-Z0-9._-]{3,40}$/.test(String(username).trim())) {
        errors.push('Username must be 3-40 characters (letters, numbers, ., _, -).');
      }
    }
    if (!isValidEmail(email)) {
      errors.push('A valid email address is required.');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      errors.push('Password must be at least 6 characters long.');
    }

    // Security rule: normal registration only allows 'student' or 'opportunity_provider'
    const requestedRole = role === 'opportunity_provider' ? 'opportunity_provider' : 'student';
    if (role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrator role cannot be self-assigned during registration.',
      });
    }

    if (requestedRole === 'opportunity_provider' && (!organization_name || !organization_name.trim())) {
      errors.push('Organization name is required for Opportunity Provider accounts.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Registration validation failed.',
        errors,
      });
    }

    const existing = await userQueries.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    if (username && String(username).trim()) {
      const existingUsername = await userQueries.findUserByUsername(username);
      if (existingUsername) {
        return res.status(409).json({
          success: false,
          message: 'This username is already taken.',
        });
      }
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await userQueries.createUserWithProfile({
      name,
      username: username ? String(username).trim() : null,
      email,
      passwordHash,
      role: requestedRole,
      organizationName: organization_name,
      avatarStyle: avatar_style === 'male' ? 'male' : 'female',
    });

    const token = signToken(user);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Authenticates an existing user with email or username + password and sets an HTTP-only JWT cookie.
 * @route POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { identifier, email, password } = req.body;
    const loginKey = (identifier || email || '').trim();
    if (!loginKey || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email or username and password are required.',
      });
    }

    const userRecord = await userQueries.findUserByIdentifier(loginKey);
    if (!userRecord) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    if (!userRecord.is_active) {
      const reasonText = userRecord.status_reason
        ? ` Reason: ${userRecord.status_reason}`
        : '';
      return res.status(403).json({
        success: false,
        message: `Your account is currently deactivated.${reasonText} Please contact an administrator.`,
      });
    }

    const isMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      username: userRecord.username,
      email: userRecord.email,
      role: userRecord.role,
      organization_name: userRecord.organization_name,
      avatar_style: userRecord.avatar_style || 'female',
      is_active: userRecord.is_active,
      created_at: userRecord.created_at,
    };

    const token = signToken(user);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Clears the HTTP-only authentication cookie.
 * @route POST /api/auth/logout
 */
const logout = (req, res) => {
  const options = getCookieOptions();
  res.clearCookie(COOKIE_NAME, {
    httpOnly: options.httpOnly,
    secure: options.secure,
    sameSite: options.sameSite,
    path: options.path,
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * Returns the currently authenticated user.
 * @route GET /api/auth/me
 */
const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};

const updateAccount = async (req, res, next) => {
  try {
    const { name, username } = req.body;
    if (name !== undefined && (!String(name).trim() || String(name).trim().length < 2)) {
      return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
    }
    if (username !== undefined && String(username).trim() !== '') {
      const cleanU = String(username).trim();
      if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanU)) {
        return res.status(400).json({
          success: false,
          message: 'Username must be 3-40 characters (letters, numbers, ., _, -).',
        });
      }
      const existing = await userQueries.findUserByUsername(cleanU);
      if (existing && existing.id !== req.user.id) {
        return res.status(409).json({ success: false, message: 'This username is already taken.' });
      }
    }

    const updated = await userQueries.updateAccountBasic(req.user.id, { name, username });
    res.status(200).json({
      success: true,
      message: 'Account settings updated.',
      data: { user: { ...req.user, ...updated } },
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    const userRecord = await userQueries.findUserWithPasswordById(req.user.id);
    if (!userRecord) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const isMatch = await bcrypt.compare(currentPassword, userRecord.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await userQueries.updateUserPassword(req.user.id, newHash);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateAccount,
  changePassword,
};
