import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  createUserSchema,
  loginUserSchema,
  changePasswordSchema,
  refreshTokenSchema
} from '../validators/user.validator';

const router = Router();

router.post('/register', validateRequest(createUserSchema), AuthController.register);

router.post('/login', validateRequest(loginUserSchema), AuthController.login);

// 刷新访问令牌
router.post('/refresh', validateRequest(refreshTokenSchema), AuthController.refreshToken);

router.post('/logout', AuthController.logout);

router.get('/profile', authenticateToken, AuthController.getProfile);

router.put('/change-password',
  authenticateToken,
  validateRequest(changePasswordSchema),
  AuthController.changePassword
);

router.put('/verify-email', authenticateToken, AuthController.verifyEmail);

export default router;