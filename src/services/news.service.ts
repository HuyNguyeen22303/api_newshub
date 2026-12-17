// services/news.service.ts
// Business logic cho tin tức: CRUD + search + sort + pagination

import mongoose from 'mongoose';
import News, { INews } from '../models/news.model.js';
import ApiError from '../utils/ApiError.js';
import {
    NEWS_CATEGORIES,
    NEWS_SORT_FIELDS,
    NEWS_STATUS,
    PAGINATION,
    NewsCategory,
    NewsSortField,
    NewsStatus,
} from '../constants/index.js';

// ==============================
// Interfaces
// ==============================
export interface NewsListQuery {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    status?: string;
    author?: string;
    sortBy?: string;
    order?: 'asc' | 'desc';
}

export interface CreateNewsPayload {
    title: string;
    content: string;
    summary?: string;
    category: string;
    tags?: string[] | string;
    thumbnail?: string;
    status?: string;
}

export interface UpdateNewsPayload {
    title?: string;
    content?: string;
    summary?: string;
    category?: string;
    tags?: string[] | string;
    thumbnail?: string;
    status?: string;
}

// ==============================
// Helpers
// ==============================
const parseTags = (tags: unknown): string[] | undefined => {
    if (tags === undefined) return undefined;
    if (Array.isArray(tags)) {
        return tags.map((t) => String(t).trim()).filter(Boolean);
    }
    if (typeof tags === 'string') {
        const trimmed = tags.trim();
        if (!trimmed) return [];
        if (trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    return parsed.map((t) => String(t).trim()).filter(Boolean);
                }
            } catch {
                // Fallback sang tách theo dấu phẩy nếu JSON không hợp lệ
            }
        }
        return trimmed
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    return undefined;
};

const queryNewsList = async (
    baseFilter: Record<string, unknown>,
    query: NewsListQuery,
    authorSelect: string
) => {
    const page = Math.max(
        PAGINATION.DEFAULT_PAGE,
        Math.floor(Number(query.page) || PAGINATION.DEFAULT_PAGE)
    );
    const limit = Math.min(
        PAGINATION.MAX_LIMIT,
        Math.max(1, Math.floor(Number(query.limit) || PAGINATION.DEFAULT_LIMIT))
    );

    const sortBy = (query.sortBy || 'createdAt') as NewsSortField;
    if (!NEWS_SORT_FIELDS.includes(sortBy)) {
        throw new ApiError(
            400,
            `Trường sắp xếp không hợp lệ: ${query.sortBy}. Cho phép: ${NEWS_SORT_FIELDS.join(', ')}`
        );
    }

    const order: 1 | -1 = query.order === 'asc' ? 1 : -1;
    const filter: Record<string, unknown> = { ...baseFilter };

    if (query.category) {
        if (!NEWS_CATEGORIES.includes(query.category as NewsCategory)) {
            throw new ApiError(
                400,
                `Danh mục không hợp lệ: ${query.category}. Cho phép: ${NEWS_CATEGORIES.join(', ')}`
            );
        }
        filter.category = query.category;
    }

    if (query.search !== undefined) {
        if (typeof query.search !== 'string') {
            throw new ApiError(400, 'Tham số search phải là chuỗi');
        }
        if (query.search.trim()) {
            filter.$text = { $search: query.search.trim() };
        }
    }

    const sort: Record<string, 1 | -1> = { [sortBy]: order };
    const skip = (page - 1) * limit;

    const [news, total] = await Promise.all([
        News.find(filter)
            .populate('author', authorSelect)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .lean(),
        News.countDocuments(filter),
    ]);

    return {
        news,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// ==============================
// GET ALL (PUBLIC) — Danh sách tin tức đã xuất bản
// ==============================
export const getAllNewsService = async (query: NewsListQuery) => {
    return queryNewsList(
        { isDeleted: false, status: 'published' },
        query,
        'name avatar'
    );
};

// ==============================
// GET BY ID (PUBLIC) — Chi tiết 1 tin tức đã xuất bản + tăng viewCount
// ==============================
export const getNewsByIdService = async (id: string) => {
    const news = await News.findOneAndUpdate(
        { _id: id, isDeleted: false, status: 'published' },
        { $inc: { viewCount: 1 } },
        { new: true }
    )
        .populate('author', 'name avatar email')
        .lean();

    if (!news) {
        throw new ApiError(404, 'Không tìm thấy tin tức');
    }

    return news;
};

// ==============================
// GET MANAGE (PRIVATE) — Tìm kiếm, lọc, sắp xếp tin tức nội bộ
// ==============================
export const getManageNewsService = async (
    query: NewsListQuery,
    userId: string,
    userRole: string
) => {
    const baseFilter: Record<string, unknown> = { isDeleted: false };

    if (userRole === 'reporter') {
        baseFilter.author = userId;
    } else if (query.author) {
        if (!mongoose.Types.ObjectId.isValid(query.author)) {
            throw new ApiError(400, 'author ID không hợp lệ');
        }
        baseFilter.author = query.author;
    }

    if (query.status) {
        if (!NEWS_STATUS.includes(query.status as NewsStatus)) {
            throw new ApiError(
                400,
                `Trạng thái không hợp lệ: ${query.status}. Cho phép: ${NEWS_STATUS.join(', ')}`
            );
        }
        baseFilter.status = query.status;
    }

    return queryNewsList(baseFilter, query, 'name avatar email');
};

// ==============================
// GET MANAGE BY ID (PRIVATE) — Xem chi tiết bài nội bộ (không tăng viewCount)
// ==============================
export const getManageNewsByIdService = async (
    id: string,
    userId: string,
    userRole: string
) => {
    const news = await News.findOne({ _id: id, isDeleted: false })
        .populate('author', 'name avatar email')
        .lean();

    if (!news) {
        throw new ApiError(404, 'Không tìm thấy tin tức');
    }

    const authorId =
        typeof news.author === 'object' && news.author !== null && '_id' in news.author
            ? String((news.author as { _id: unknown })._id)
            : String(news.author);

    if (userRole !== 'admin' && userRole !== 'editor' && authorId !== userId) {
        throw new ApiError(403, 'Bạn không có quyền xem bài viết này');
    }

    return news;
};

// ==============================
// CREATE — Tạo tin tức mới
// ==============================
export const createNewsService = async (
    data: CreateNewsPayload,
    authorId: string,
    userRole: string
) => {
    if (data.status && !NEWS_STATUS.includes(data.status as NewsStatus)) {
        throw new ApiError(
            400,
            `Trạng thái không hợp lệ: ${data.status}. Cho phép: ${NEWS_STATUS.join(', ')}`
        );
    }

    // Phóng viên (reporter) → mặc định 'pending', chỉ được chọn 'draft' hoặc 'pending'
    // Admin / Editor → mặc định 'published' hoặc theo status lựa chọn
    let status: NewsStatus;
    if (userRole === 'reporter') {
        status = data.status === 'draft' ? 'draft' : 'pending';
    } else {
        status = (data.status as NewsStatus) || 'published';
    }

    const news = await News.create({
        title: data.title,
        content: data.content,
        summary: data.summary,
        category: data.category as NewsCategory,
        tags: parseTags(data.tags) ?? [],
        thumbnail: data.thumbnail,
        status,
        author: authorId,
    });

    return news;
};

// ==============================
// UPDATE — Cập nhật tin tức (chỉ pick các field được phép)
// ==============================
export const updateNewsService = async (
    id: string,
    updateData: UpdateNewsPayload,
    userId: string,
    userRole: string
) => {
    const news = await News.findOne({ _id: id, isDeleted: false });

    if (!news) {
        throw new ApiError(404, 'Không tìm thấy tin tức');
    }

    // Kiểm tra quyền: admin & editor sửa được tất cả, reporter chỉ sửa bài của chính mình
    if (userRole !== 'admin' && userRole !== 'editor' && news.author.toString() !== userId) {
        throw new ApiError(403, 'Bạn không có quyền sửa bài viết này');
    }

    if (updateData.status !== undefined) {
        if (!NEWS_STATUS.includes(updateData.status as NewsStatus)) {
            throw new ApiError(
                400,
                `Trạng thái không hợp lệ: ${updateData.status}. Cho phép: ${NEWS_STATUS.join(', ')}`
            );
        }

        if (userRole === 'reporter' && !['draft', 'pending'].includes(updateData.status)) {
            throw new ApiError(
                403,
                `Reporter không có quyền chuyển trạng thái bài viết sang ${updateData.status}. Chỉ admin/editor mới được duyệt bài.`
            );
        }
    }

    // Chỉ gán các field được phép cập nhật (tránh mass assignment vào author, viewCount, isDeleted...)
    const sanitizedUpdate: Partial<INews> = {};
    if (updateData.title !== undefined) sanitizedUpdate.title = updateData.title;
    if (updateData.content !== undefined) sanitizedUpdate.content = updateData.content;
    if (updateData.summary !== undefined) sanitizedUpdate.summary = updateData.summary;
    if (updateData.category !== undefined) sanitizedUpdate.category = updateData.category as NewsCategory;
    if (updateData.thumbnail !== undefined) sanitizedUpdate.thumbnail = updateData.thumbnail;
    if (updateData.status !== undefined) sanitizedUpdate.status = updateData.status as NewsStatus;

    const parsedTags = parseTags(updateData.tags);
    if (parsedTags !== undefined) {
        sanitizedUpdate.tags = parsedTags;
    }

    Object.assign(news, sanitizedUpdate);
    await news.save(); // Trigger pre-save hook (update slug nếu title đổi, set publishedAt nếu published)

    return news;
};

// ==============================
// DELETE — Xóa mềm tin tức
// ==============================
export const deleteNewsService = async (id: string, userId: string, userRole: string) => {
    const news = await News.findOne({ _id: id, isDeleted: false });

    if (!news) {
        throw new ApiError(404, 'Không tìm thấy tin tức');
    }

    if (userRole !== 'admin' && userRole !== 'editor' && news.author.toString() !== userId) {
        throw new ApiError(403, 'Bạn không có quyền xóa bài viết này');
    }

    news.isDeleted = true;
    await news.save();

    return news;
};

// ==============================
// APPROVE — Admin duyệt bài viết
// ==============================
export const approveNewsService = async (id: string) => {
    const news = await News.findOne({ _id: id, isDeleted: false });

    if (!news) {
        throw new ApiError(404, 'Không tìm thấy tin tức');
    }

    if (news.status !== 'pending') {
        throw new ApiError(400, `Chỉ duyệt được bài đang ở trạng thái pending. Bài này đang ở: ${news.status}`);
    }

    news.status = 'published';
    news.publishedAt = new Date();
    await news.save();

    return news;
};

// ==============================
// REJECT — Admin từ chối bài viết
// ==============================
export const rejectNewsService = async (id: string, reason?: string) => {
    const news = await News.findOne({ _id: id, isDeleted: false });

    if (!news) {
        throw new ApiError(404, 'Không tìm thấy tin tức');
    }

    if (news.status !== 'pending') {
        throw new ApiError(400, `Chỉ từ chối được bài đang ở trạng thái pending. Bài này đang ở: ${news.status}`);
    }

    news.status = 'rejected';
    await news.save();

    return { news, reason: reason || 'Không đạt yêu cầu' };
};

// ==============================
// GET PENDING — Danh sách bài chờ duyệt (Admin)
// ==============================
export const getPendingNewsService = async (query: NewsListQuery) => {
    return queryNewsList(
        { status: 'pending', isDeleted: false },
        query,
        'name avatar email'
    );
};
