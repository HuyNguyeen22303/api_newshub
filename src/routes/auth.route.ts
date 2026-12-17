// auth.route.ts
// Router xác thực — đăng ký, đăng nhập, refresh token, đăng xuất

import { Router } from 'express';
import { register, login, refreshToken, logout } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireBodyFields } from '../middlewares/validate.middleware.js';

const authRouter = Router();

// 🌐 PUBLIC ROUTES
authRouter.post('/register', requireBodyFields(['name', 'email', 'password']), register);
authRouter.post('/login', requireBodyFields(['email', 'password']), login);
authRouter.post('/refresh-token', requireBodyFields(['refreshToken']), refreshToken);

// 🔒 PRIVATE ROUTES (cần đăng nhập)
authRouter.post('/logout', authMiddleware, logout);

export default authRouter;
