// routes/upload.route.ts
// Router upload & xóa file — PUBLIC (serve) + PRIVATE (upload, delete)

import { Router } from 'express';
import {
    uploadImage,
    uploadImages,
    uploadFile,
    uploadFiles,
    serveFile,
    deleteFile,
} from '../controllers/upload.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import {
    uploadSingle,
    uploadMultiple,
    uploadFileSingle,
    uploadFileMultiple,
} from '../middlewares/upload.middleware.js';
import { UPLOAD_MAX_FILES_COUNT } from '../constants/index.js';

const uploadRouter = Router();

// ==================
// 🌐 PUBLIC ROUTES (Serve file qua proxy)
// ==================
uploadRouter.get('/image/:fileId', serveFile);
uploadRouter.get('/file/:fileId', serveFile);

// ==================
// 🔒 PRIVATE ROUTES (Upload file — cần đăng nhập)
// ==================
uploadRouter.post('/image', authMiddleware, uploadSingle('image'), uploadImage);
uploadRouter.post(
    '/images',
    authMiddleware,
    uploadMultiple('images', UPLOAD_MAX_FILES_COUNT),
    uploadImages
);
uploadRouter.post('/file', authMiddleware, uploadFileSingle('file'), uploadFile);
uploadRouter.post(
    '/files',
    authMiddleware,
    uploadFileMultiple('files', UPLOAD_MAX_FILES_COUNT),
    uploadFiles
);

// ==================
// 🔒 PRIVATE ROUTES (Xóa file — chủ file hoặc admin/editor)
// ==================
uploadRouter.delete('/image/:fileId', authMiddleware, deleteFile);
uploadRouter.delete('/file/:fileId', authMiddleware, deleteFile);
uploadRouter.delete('/:fileId', authMiddleware, deleteFile);

export default uploadRouter;
