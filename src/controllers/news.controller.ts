// news.controller.ts
// Controller tin tức — nhận request, gọi service, trả response

import { Request, Response, NextFunction } from 'express';
import {
    getAllNewsService,
    getNewsByIdService,
    getManageNewsService,
    getManageNewsByIdService,
    createNewsService,
    updateNewsService,
    deleteNewsService,
    approveNewsService,
    rejectNewsService,
    getPendingNewsService,
} from '../services/news.service.js';
import { uploadAssetService } from '../services/upload.service.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

// =============================================
// GET /api/news — Lấy danh sách tin tức (PUBLIC)
// =============================================
export const getAllNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { page, limit, search, category, sortBy, order } = req.query;

        const result = await getAllNewsService({
            page: Number(page) || undefined,
            limit: Number(limit) || undefined,
            search: search as string | undefined,
            category: category as string | undefined,
            sortBy: sortBy as string | undefined,
            order: order as 'asc' | 'desc' | undefined,
        });

        sendSuccess(res, 200, 'Lấy danh sách tin tức thành công', result.news, result.pagination);
    } catch (error) {
        next(error);
    }
};

// =============================================
// GET /api/news/manage — Tìm kiếm, lọc, sắp xếp tin tức (PRIVATE)
// =============================================
export const getManageNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { page, limit, search, category, status, author, sortBy, order } = req.query;

        const result = await getManageNewsService(
            {
                page: Number(page) || undefined,
                limit: Number(limit) || undefined,
                search: search as string | undefined,
                category: category as string | undefined,
                status: status as string | undefined,
                author: author as string | undefined,
                sortBy: sortBy as string | undefined,
                order: order as 'asc' | 'desc' | undefined,
            },
            req.user!._id,
            req.user!.role
        );

        sendSuccess(res, 200, 'Lấy danh sách tin tức quản trị thành công', result.news, result.pagination);
    } catch (error) {
        next(error);
    }
};

// =============================================
// GET /api/news/manage/:id — Chi tiết tin tức nội bộ (PRIVATE)
// =============================================
export const getManageNewsById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const news = await getManageNewsByIdService(id as string, req.user!._id, req.user!.role);

        sendSuccess(res, 200, 'Lấy chi tiết tin tức thành công', news);
    } catch (error) {
        next(error);
    }
};

// =============================================
// GET /api/news/:id — Lấy chi tiết 1 tin tức (PUBLIC)
// =============================================
export const getNewsById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const news = await getNewsByIdService(id as string);

        sendSuccess(res, 200, 'Lấy chi tiết tin tức thành công', news);
    } catch (error) {
        next(error);
    }
};

// =============================================
// POST /api/news — Tạo tin tức mới (PRIVATE)
// =============================================
export const createNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { title, content, summary, category, tags, status } = req.body || {};

        if (
            typeof title !== 'string' || !title.trim() ||
            typeof content !== 'string' || !content.trim() ||
            typeof category !== 'string' || !category.trim()
        ) {
            throw new ApiError(400, 'Vui lòng nhập đầy đủ title, content, category');
        }

        // Nếu có file ảnh thumbnail → upload lên Telegram và lưu metadata
        let thumbnail: string | undefined = req.body?.thumbnail;
        if (req.file) {
            const uploaded = await uploadAssetService(req.file, req.user!._id, 'image');
            thumbnail = uploaded.url;
        }

        const news = await createNewsService(
            { title, content, summary, category, tags, thumbnail, status },
            req.user!._id,
            req.user!.role
        );

        const message = news.status === 'pending'
            ? 'Tạo tin tức thành công, đang chờ biên tập viên/admin duyệt'
            : 'Tạo tin tức thành công';

        sendSuccess(res, 201, message, news);
    } catch (error) {
        next(error);
    }
};

// =============================================
// PUT /api/news/:id — Cập nhật tin tức (PRIVATE)
// =============================================
export const updateNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { title, content, summary, category, tags, status } = req.body || {};
        let thumbnail: string | undefined = req.body?.thumbnail;

        // Nếu có file ảnh thumbnail mới → upload lên Telegram và lưu metadata
        if (req.file) {
            const uploaded = await uploadAssetService(req.file, req.user!._id, 'image');
            thumbnail = uploaded.url;
        }

        const news = await updateNewsService(
            id as string,
            { title, content, summary, category, tags, thumbnail, status },
            req.user!._id,
            req.user!.role
        );

        sendSuccess(res, 200, 'Cập nhật tin tức thành công', news);
    } catch (error) {
        next(error);
    }
};

// =============================================
// DELETE /api/news/:id — Xóa tin tức (PRIVATE)
// =============================================
export const deleteNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        await deleteNewsService(id as string, req.user!._id, req.user!.role);

        sendSuccess(res, 200, 'Xóa tin tức thành công', { id });
    } catch (error) {
        next(error);
    }
};

// =============================================
// PATCH /api/news/:id/approve — Admin duyệt bài (ADMIN ONLY)
// =============================================
export const approveNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const news = await approveNewsService(id as string);

        sendSuccess(res, 200, 'Duyệt bài viết thành công', news);
    } catch (error) {
        next(error);
    }
};

// =============================================
// PATCH /api/news/:id/reject — Admin từ chối bài (ADMIN ONLY)
// =============================================
export const rejectNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { reason } = req.body || {};
        const result = await rejectNewsService(id as string, reason);

        sendSuccess(res, 200, 'Từ chối bài viết', result);
    } catch (error) {
        next(error);
    }
};

// =============================================
// GET /api/news/pending — Danh sách bài chờ duyệt (ADMIN ONLY)
// =============================================
export const getPendingNews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { page, limit, search, category, sortBy, order } = req.query;
        const result = await getPendingNewsService({
            page: Number(page) || undefined,
            limit: Number(limit) || undefined,
            search: search as string | undefined,
            category: category as string | undefined,
            sortBy: sortBy as string | undefined,
            order: order as 'asc' | 'desc' | undefined,
        });

        sendSuccess(res, 200, 'Danh sách bài chờ duyệt', result.news, result.pagination);
    } catch (error) {
        next(error);
    }
};
