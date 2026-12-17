// middlewares/upload.middleware.ts
// Cấu hình Multer — parse file upload từ multipart/form-data

import multer from 'multer';
import ApiError from '../utils/ApiError.js';
import {
    ALLOWED_FILE_MIME_TYPES,
    ALLOWED_IMAGE_MIME_TYPES,
    UPLOAD_MAX_FILES_COUNT,
    UPLOAD_MAX_FILE_SIZE,
} from '../constants/index.js';

const createUploader = (allowedMimeTypes: readonly string[]) =>
    multer({
        storage: multer.memoryStorage(),
        limits: {
            fileSize: UPLOAD_MAX_FILE_SIZE,
        },
        fileFilter: (_req, file, cb) => {
            if (allowedMimeTypes.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(
                    new ApiError(
                        400,
                        `Định dạng file không hợp lệ: ${file.mimetype}. Chỉ chấp nhận: ${allowedMimeTypes.join(', ')}`
                    )
                );
            }
        },
    });

const imageUpload = createUploader(ALLOWED_IMAGE_MIME_TYPES);
const fileUpload = createUploader(ALLOWED_FILE_MIME_TYPES);

/**
 * Upload 1 ảnh — dùng cho thumbnail, avatar
 */
export const uploadSingle = (fieldName: string) => imageUpload.single(fieldName);

/**
 * Upload nhiều ảnh
 */
export const uploadMultiple = (
    fieldName: string,
    maxCount: number = UPLOAD_MAX_FILES_COUNT
) => imageUpload.array(fieldName, maxCount);

/**
 * Upload 1 file tài liệu / ảnh
 */
export const uploadFileSingle = (fieldName: string) => fileUpload.single(fieldName);

/**
 * Upload nhiều file tài liệu / ảnh
 */
export const uploadFileMultiple = (
    fieldName: string,
    maxCount: number = UPLOAD_MAX_FILES_COUNT
) => fileUpload.array(fieldName, maxCount);

export default imageUpload;
