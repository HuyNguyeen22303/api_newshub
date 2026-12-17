// auth.controller.ts
// Controller xác thực — nhận request, gọi service, trả response

import { Request, Response, NextFunction } from 'express';
import {
    registerService,
    loginService,
    refreshTokenService,
    logoutService,
} from '../services/auth.service.js';
import { assertRequiredBodyStrings } from '../middlewares/validate.middleware.js';
import { sendSuccess } from '../utils/ApiResponse.js';

// =============================================
// POST /api/auth/register — Đăng ký tài khoản
// =============================================
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        assertRequiredBodyStrings(req.body, ['name', 'email', 'password']);
        const { name, email, password } = req.body;
        const result = await registerService({ name, email, password });

        sendSuccess(res, 201, 'Đăng ký thành công', result);
    } catch (error) {
        next(error);
    }
};

// =============================================
// POST /api/auth/login — Đăng nhập
// =============================================
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        assertRequiredBodyStrings(req.body, ['email', 'password']);
        const { email, password } = req.body;
        const result = await loginService({ email, password });

        sendSuccess(res, 200, 'Đăng nhập thành công', result);
    } catch (error) {
        next(error);
    }
};

// =============================================
// POST /api/auth/refresh-token — Cấp access token mới
// =============================================
export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        assertRequiredBodyStrings(req.body, ['refreshToken']);
        const { refreshToken: token } = req.body;
        const result = await refreshTokenService(token);

        sendSuccess(res, 200, 'Cấp token mới thành công', result);
    } catch (error) {
        next(error);
    }
};

// =============================================
// POST /api/auth/logout — Đăng xuất
// =============================================
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        await logoutService(req.user!._id);

        sendSuccess(res, 200, 'Đăng xuất thành công');
    } catch (error) {
        next(error);
    }
};
