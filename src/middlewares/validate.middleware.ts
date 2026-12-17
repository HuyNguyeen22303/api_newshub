// middlewares/validate.middleware.ts
// Middleware validate các tham số Request (ObjectId, query, body)

import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

/**
 * Kiểm tra param :id (hoặc tên param bất kỳ) có phải MongoDB ObjectId hợp lệ không
 */
export const validateObjectId = (paramName: string = 'id') => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const value = req.params[paramName];
        if (!value || typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) {
            next(new ApiError(400, `${paramName} không hợp lệ`));
            return;
        }
        next();
    };
};

/**
 * Kiểm tra danh sách trường bắt buộc có mặt và không rỗng trong req.body
 */
export const requireBodyFields = (fields: string[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const body = req.body as Record<string, unknown> | undefined;
        if (!body || typeof body !== 'object') {
            next(new ApiError(400, 'Request body không hợp lệ'));
            return;
        }

        const missing = fields.filter((field) => {
            const val = body[field];
            return val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
        });

        if (missing.length > 0) {
            next(new ApiError(400, `Thiếu hoặc rỗng các trường bắt buộc: ${missing.join(', ')}`));
            return;
        }

        next();
    };
};
