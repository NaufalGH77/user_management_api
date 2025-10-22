// src/routes/userRoutes.js
import express from 'express';
import { getUsers, getUserById, updateProfile, uploadAvatar, deleteUser } from '../controllers/userController.js';
import { verifyToken } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.get('/', verifyToken, getUsers);
router.get('/:id', verifyToken, getUserById);
router.put('/:id', verifyToken, updateProfile); // edit profile (only owner allowed in controller)
router.post('/avatar', verifyToken, upload.single('file'), uploadAvatar);
router.delete('/:id', verifyToken, deleteUser);

export default router;
