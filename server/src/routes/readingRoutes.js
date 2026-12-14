import { Router } from 'express';
import { createReading, listReadings, getReading, updateReading, deleteReading } from '../controllers/readingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.post('/', createReading);
router.get('/', listReadings);
router.get('/:id', getReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);
export default router;
