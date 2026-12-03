import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { User } from '../models/index.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const passwordRule = (value) =>
  value.length >= 8 &&
  value.length <= 16 &&
  /[A-Z]/.test(value) &&
  /[^A-Za-z0-9]/.test(value);

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }

  next();
};

router.post(
  '/signup',
  [
    body('name')
      .isLength({ min: 20, max: 60 })
      .withMessage('Name must be 20–60 characters'),
    body('email')
      .isEmail()
      .withMessage('Enter a valid email'),
    body('address')
      .optional({ values: 'falsy' })
      .isLength({ max: 400 }),
    body('password')
      .custom(passwordRule)
      .withMessage('Password must be 8–16 characters with an uppercase letter and a special character'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, address, password } = req.body;

      if (await User.findOne({ where: { email } })) {
        return res.status(409).json({ message: 'Email is already registered' });
      }

      const user = await User.create({
        name,
        email,
        address,
        password: await bcrypt.hash(password, 12),
        role: 'USER',
      });

      res.status(201).json({
        message: 'Registration successful',
        user: { id: user.id, name, email, role: user.role },
      });
    } catch (e) {
      next(e);
    }
  }
);

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });

    if (!user || !(await bcrypt.compare(password || '', user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const currentUser = await User.findByPk(req.user.id);

    if (!(await bcrypt.compare(currentPassword || '', currentUser.password))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    if (!passwordRule(newPassword || '')) {
      return res.status(400).json({
        message: 'New password must be 8–16 characters with an uppercase letter and a special character',
      });
    }

    await User.update(
      { password: await bcrypt.hash(newPassword, 12) },
      { where: { id: req.user.id } }
    );

    res.json({ message: 'Password updated' });
  } catch (e) {
    next(e);
  }
});

export default router;