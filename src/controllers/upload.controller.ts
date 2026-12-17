// controllers/upload.controller.ts
// Controller upload & xóa file — nhận file từ Multer, gọi uploadService, trả response

import { Request, Response, NextFunction } from 'express';
import {
    uploadAssetService,
    serveAssetService,
    deleteAssetService,
} from '../services/upload.service.js';
import { UploadFileType } from '../models/upload.model.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const handleSingleUpload = (fileType: UploadFileType, emptyMsg: string, successMsg: string) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            if (!req.file) {
                throw new ApiError(400, emptyMsg);
            }

            const result = await uploadAssetService(req.file, req.user!._id, fileType);
            sendSuccess(res, 200, successMsg, result);
        } catch (error) {
            next(error);
        }
    };
};

const handleMultipleUpload = (fileType: UploadFileType, emptyMsg: string, label: string) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const files = req.files as Express.Multer.File[];
            if (!files || files.length === 0) {
                throw new ApiError(400, emptyMsg);
            }

            const results = await Promise.all(
                files.map((file) => uploadAssetService(file, req.user!._id, fileType))
            );

            sendSuccess(res, 200, `Upload ${results.length} ${label} thành công`, results);
        } catch (error) {
            next(error);
        }
    };
};

// POST /api/upload/image — Upload 1 ảnh (PRIVATE)
export const uploadImage = handleSingleUpload(
    'image',
    'Vui lòng chọn file ảnh để upload',
    'Upload ảnh thành công'
);

// POST /api/upload/images — Upload nhiều ảnh (PRIVATE)
export const uploadImages = handleMultipleUpload(
    'image',
    'Vui lòng chọn ít nhất 1 file ảnh để upload',
    'ảnh'
);

// POST /api/upload/file — Upload 1 file tài liệu/ảnh (PRIVATE)
export const uploadFile = handleSingleUpload(
    'file',
    'Vui lòng chọn file để upload',
    'Upload file thành công'
);

// POST /api/upload/files — Upload nhiều file tài liệu/ảnh (PRIVATE)
export const uploadFiles = handleMultipleUpload(
    'file',
    'Vui lòng chọn ít nhất 1 file để upload',
    'file'
);

// GET /api/upload/image/:fileId & GET /api/upload/file/:fileId — Serve file qua proxy (PUBLIC)
export const serveFile = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { fileId } = req.params;
        if (!fileId || typeof fileId !== 'string') {
            throw new ApiError(400, 'Thiếu file ID');
        }

        const { buffer, contentType, originalName } = await serveAssetService(fileId);

        const headers: Record<string, string> = {
            'Content-Type': contentType,
            'Content-Length': buffer.length.toString(),
            'Cache-Control': 'public, max-age=86400',
        };

        if (originalName && !contentType.startsWith('image/')) {
            const safeAsciiName = originalName.replace(/[^\x20-\x7E]|["\\]/g, '_');
            headers['Content-Disposition'] =
                `inline; filename="${safeAsciiName}"; filename*=UTF-8''${encodeURIComponent(originalName)}`;
        }

        res.set(headers);
        res.send(buffer);
    } catch (error) {
        next(error);
    }
};

// DELETE /api/upload/image/:fileId & DELETE /api/upload/file/:fileId & DELETE /api/upload/:fileId — Xóa file (PRIVATE)
export const deleteFile = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { fileId } = req.params;
        if (!fileId || typeof fileId !== 'string') {
            throw new ApiError(400, 'Thiếu file ID');
        }

        const result = await deleteAssetService(fileId, req.user!._id, req.user!.role);
        sendSuccess(res, 200, 'Xóa file thành công', result);
    } catch (error) {
        next(error);
    }
};
