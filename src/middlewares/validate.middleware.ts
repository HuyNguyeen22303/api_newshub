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
 * Validate req.body là object và các trường bắt buộc phải là chuỗi không rỗng
 */
export const assertRequiredBodyStrings = (body: unknown, fields: string[]): void => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new ApiError(400, 'Request body không hợp lệ');
    }

    const record = body as Record<string, unknown>;
    const missing = fields.filter((field) => {
        const val = record[field];
        return typeof val !== 'string' || val.trim() === '';
    });

    if (missing.length > 0) {
        throw new ApiError(400, `Thiếu hoặc không hợp lệ các trường bắt buộc: ${missing.join(', ')}`);
    }
};

/**
 * Middleware kiểm tra danh sách trường bắt buộc phải là chuỗi không rỗng trong req.body
 */
export const requireBodyFields = (fields: string[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            assertRequiredBodyStrings(req.body, fields);
            next();
        } catch (error) {
            next(error);
        }
    };
};
