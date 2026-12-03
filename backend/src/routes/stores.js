import { Router } from 'express';
import { Op, fn, col } from 'sequelize';
import { Store, Rating, User } from '../models/index.js';
import { authenticate, allow } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', allow('ADMIN', 'USER'), async (req, res, next) => {
  try {
    const { search = '', sort = 'name', order = 'ASC' } = req.query;

    const sortField = ['name', 'email', 'address', 'createdAt'].includes(sort) ? sort : 'name';
    const sortOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const where = search
      ? {
          [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            { address: { [Op.like]: `%${search}%` } },
          ],
        }
      : {};

    const stores = await Store.findAll({
      where,
      order: [[sortField, sortOrder]],
      include: [{ model: Rating, attributes: [] }],
      attributes: {
        include: [[fn('COALESCE', fn('AVG', col('Ratings.value')), 0), 'averageRating']],
      },
      group: ['Store.id'],
    });

    const storeIds = stores.map((store) => store.id);

    const myRatings = await Rating.findAll({
      where: { user_id: req.user.id, store_id: storeIds },
    });

    const myRatingMap = new Map(myRatings.map((r) => [r.store_id, r.value]));

    res.json(
      stores.map((store) => ({
        ...store.toJSON(),
        averageRating: Number(store.get('averageRating')),
        myRating: myRatingMap.get(store.id) || null,
      }))
    );
  } catch (e) {
    next(e);
  }
});

router.post('/:id/rating', allow('USER'), async (req, res, next) => {
  try {
    const value = Number(req.body.value);

    if (!Number.isInteger(value) || value < 1 || value > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
    }

    const store = await Store.findByPk(req.params.id);

    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    const [rating, created] = await Rating.findOrCreate({
      where: { user_id: req.user.id, store_id: store.id },
      defaults: { value },
    });

    if (!created) {
      await rating.update({ value });
    }

    res.json({
      message: created ? 'Rating submitted' : 'Rating updated',
      rating,
    });
  } catch (e) {
    next(e);
  }
});

router.get('/owner/summary', allow('OWNER'), async (req, res, next) => {
  try {
    const stores = await Store.findAll({
      where: { owner_id: req.user.id },
    });

    const result = await Promise.all(
      stores.map(async (store) => {
        const ratings = await Rating.findAll({
          where: { store_id: store.id },
          include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
          order: [['createdAt', 'DESC']],
        });

        const average = ratings.length
          ? ratings.reduce((sum, r) => sum + r.value, 0) / ratings.length
          : 0;

        return {
          ...store.toJSON(),
          averageRating: Number(average.toFixed(2)),
          ratings: ratings.map((r) => ({
            value: r.value,
            createdAt: r.createdAt,
            user: r.user,
          })),
        };
      })
    );

    res.json(result);
  } catch (e) {
    next(e);
  }
});

export default router;
