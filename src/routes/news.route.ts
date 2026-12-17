// news.route.ts
// Router tin tức — PUBLIC (đọc) + PRIVATE (quản lý, thêm/sửa/xóa, tìm kiếm/sắp xếp) + ADMIN (duyệt bài)

import { Router } from 'express';
import {
    getAllNews,
    getNewsById,
    getManageNews,
    getManageNewsById,
    createNews,
    updateNews,
    deleteNews,
    approveNews,
    rejectNews,
    getPendingNews,
} from '../controllers/news.controller.js';
import { authMiddleware, adminMiddleware, authorizeRoles } from '../middlewares/auth.middleware.js';
import { uploadSingle } from '../middlewares/upload.middleware.js';
import { validateObjectId } from '../middlewares/validate.middleware.js';

const newsRouter = Router();
const newsCreators = authorizeRoles('admin', 'editor', 'reporter');

// ==================
// 🔒 PRIVATE READ / SEARCH / SORT ROUTES (đặt TRƯỚC /:id)
// ==================
newsRouter.get('/manage', authMiddleware, newsCreators, getManageNews);
newsRouter.get('/manage/:id', authMiddleware, newsCreators, validateObjectId('id'), getManageNewsById);
newsRouter.get('/pending', authMiddleware, adminMiddleware, getPendingNews);

// ==================
// 🌐 PUBLIC ROUTES
// ==================
newsRouter.get('/', getAllNews);
newsRouter.get('/:id', validateObjectId('id'), getNewsById);

// ==================
// 🔒 AUTHORIZED CRUD ROUTES (phóng viên, biên tập viên, admin)
// ==================
newsRouter.post('/', authMiddleware, newsCreators, uploadSingle('thumbnail'), createNews);
newsRouter.put('/:id', authMiddleware, newsCreators, validateObjectId('id'), uploadSingle('thumbnail'), updateNews);
newsRouter.delete('/:id', authMiddleware, newsCreators, validateObjectId('id'), deleteNews);

// ==================
// 👑 ADMIN ROUTES (chỉ admin)
// ==================
newsRouter.patch('/:id/approve', authMiddleware, adminMiddleware, validateObjectId('id'), approveNews);
newsRouter.patch('/:id/reject', authMiddleware, adminMiddleware, validateObjectId('id'), rejectNews);

export default newsRouter;
