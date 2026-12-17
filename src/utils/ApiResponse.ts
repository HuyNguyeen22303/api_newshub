// utils/ApiResponse.ts
// Chuẩn hóa cấu trúc Response trả về cho client

import { Response } from 'express';

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface ApiResponseBody<T = unknown> {
    success: boolean;
    message: string;
    data?: T;
    pagination?: PaginationMeta;
}

/**
 * Trả về JSON response chuẩn hóa cho các request thành công
 */
export const sendSuccess = <T = unknown>(
    res: Response,
    statusCode: number,
    message: string,
    data?: T,
    pagination?: PaginationMeta
): void => {
    const body: ApiResponseBody<T> = {
        success: true,
        message,
    };

    if (data !== undefined) {
        body.data = data;
    }

    if (pagination !== undefined) {
        body.pagination = pagination;
    }

    res.status(statusCode).json(body);
};
