import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Op, fn, col } from 'sequelize';
import { User, Store, Rating } from '../models/index.js';
import { authenticate, allow } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, allow('ADMIN'));

router.get('/stats', async (req, res, next) => {
  try {
    res.json({
      users: await User.count(),
      stores: await Store.count(),
      ratings: await Rating.count(),
    });
  } catch (e) {
    next(e);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const { search = '', role, sort = 'name', order = 'ASC' } = req.query;

    const where = {};

    if (role) where.role = role;

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { address: { [Op.like]: `%${search}%` } },
      ];
    }

    const sortField = ['name', 'email', 'address', 'role'].includes(sort) ? sort : 'name';
    const sortOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    res.json(
      await User.findAll({
        where,
        attributes: { exclude: ['password'] },
        order: [[sortField, sortOrder]],
      })
    );
  } catch (e) {
    next(e);
  }
});

router.post('/users', async (req, res, next) => {
  try {
    const { name, email, address, password, role } = req.body;

    if (!name || name.length < 20 || name.length > 60) {
      return res.status(400).json({ message: 'Name must be 20–60 characters' });
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Valid email required' });
    }

    if (
      !password ||
      password.length < 8 ||
      password.length > 16 ||
      !/[A-Z]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      return res.status(400).json({
        message: 'Password must be 8–16 characters with uppercase and special character',
      });
    }

    if (!['ADMIN', 'USER', 'OWNER'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const user = await User.create({
      name,
      email,
      address,
      password: await bcrypt.hash(password, 12),
      role,
    });

    res.status(201).json({ id: user.id, name, email, address, role });
  } catch (e) {
    next(e);
  }
});

router.get('/stores', async (req, res, next) => {
  try {
    const { search = '', sort = 'name', order = 'ASC' } = req.query;

    const where = search
      ? {
          [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } },
            { address: { [Op.like]: `%${search}%` } },
          ],
        }
      : {};

    const sortField = ['name', 'email', 'address'].includes(sort) ? sort : 'name';
    const sortOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const stores = await Store.findAll({
      where,
      include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] }],
      order: [[sortField, sortOrder]],
    });

    res.json(
      await Promise.all(
        stores.map(async (store) => ({
          ...store.toJSON(),
          rating: Number(
            (await Rating.aggregate('value', 'avg', { where: { store_id: store.id } })) || 0
          ).toFixed(2),
        }))
      )
    );
  } catch (e) {
    next(e);
  }
});

router.post('/stores', async (req, res, next) => {
  try {
    const { name, email, address, ownerId } = req.body;

    if (!name || !email || !address) {
      return res.status(400).json({ message: 'Name, email and address are required' });
    }

    const owner = ownerId
      ? await User.findOne({ where: { id: ownerId, role: 'OWNER' } })
      : null;

    if (ownerId && !owner) {
      return res.status(400).json({ message: 'Selected owner does not exist' });
    }

    res.status(201).json(
      await Store.create({
        name,
        email,
        address,
        owner_id: owner?.id || null,
      })
    );
  } catch (e) {
    next(e);
  }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Store, as: 'ownedStores' }],
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (e) {
    next(e);
  }
});

export default router;
