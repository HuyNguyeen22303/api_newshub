// services/upload.service.ts
// Business logic quản lý upload, serve & xóa file

import Upload, { UploadFileType } from '../models/upload.model.js';
import ApiError from '../utils/ApiError.js';
import {
    uploadToTelegram,
    downloadFile,
    deleteFromTelegram,
} from './telegram.service.js';

export interface UploadedFileResult {
    url: string;
    file_id: string;
    file_unique_id: string;
    message_id: number;
    originalName: string;
    size: number;
    mimetype: string;
    fileType: UploadFileType;
}

/**
 * Upload file lên Telegram và lưu metadata vào MongoDB
 */
export const uploadAssetService = async (
    file: Express.Multer.File,
    userId: string,
    fileType: UploadFileType = 'image'
): Promise<UploadedFileResult> => {
    const asDocument = fileType === 'file';

    const { file_id, file_unique_id, message_id } = await uploadToTelegram(
        file.buffer,
        file.originalname,
        file.mimetype,
        asDocument
    );

    const url = fileType === 'file'
        ? `/api/upload/file/${file_id}`
        : `/api/upload/image/${file_id}`;

    await Upload.findOneAndUpdate(
        { fileId: file_id },
        {
            fileId: file_id,
            fileUniqueId: file_unique_id,
            messageId: message_id,
            originalName: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            url,
            fileType,
            uploadedBy: userId,
            isDeleted: false,
        },
        { upsert: true, new: true }
    );

    return {
        url,
        file_id,
        file_unique_id,
        message_id,
        originalName: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        fileType,
    };
};

/**
 * Lấy nội dung file để serve qua proxy (chặn nếu đã bị xóa trong DB)
 */
export const serveAssetService = async (
    fileId: string
): Promise<{ buffer: Buffer; contentType: string; originalName?: string }> => {
    const existing = await Upload.findOne({ fileId }).lean();
    if (existing && existing.isDeleted) {
        throw new ApiError(404, 'File đã bị xóa hoặc không tồn tại');
    }

    const { buffer, contentType } = await downloadFile(fileId);

    return {
        buffer,
        contentType: existing?.mimetype || contentType,
        originalName: existing?.originalName,
    };
};

/**
 * Xóa file: kiểm tra quyền, xóa trên Telegram và đánh dấu đã xóa trong DB
 */
export const deleteAssetService = async (
    fileId: string,
    userId: string,
    userRole: string
) => {
    const uploadDoc = await Upload.findOne({ fileId, isDeleted: false });

    if (!uploadDoc) {
        throw new ApiError(404, 'Không tìm thấy file hoặc file đã bị xóa');
    }

    if (
        userRole !== 'admin' &&
        userRole !== 'editor' &&
        uploadDoc.uploadedBy.toString() !== userId
    ) {
        throw new ApiError(403, 'Bạn không có quyền xóa file này');
    }

    const telegramResult = await deleteFromTelegram(uploadDoc.messageId);

    uploadDoc.isDeleted = true;
    await uploadDoc.save();

    return {
        file_id: fileId,
        deletedFromTelegram: telegramResult.deletedFromTelegram,
        ...(telegramResult.warning ? { warning: telegramResult.warning } : {}),
    };
};
