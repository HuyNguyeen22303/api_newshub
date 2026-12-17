// services/telegram.service.ts
// Service giao tiếp với Telegram Bot API — upload, serve & xóa file

import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

const getTelegramEndpoints = () => {
    const botToken = env.telegramBotToken;
    const chatId = env.telegramChatId;

    if (!botToken || !chatId) {
        throw new ApiError(
            500,
            'Thiếu cấu hình Telegram. Vui lòng set TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID trong .env'
        );
    }

    return {
        chatId,
        apiUrl: `https://api.telegram.org/bot${botToken}`,
        fileApiUrl: `https://api.telegram.org/file/bot${botToken}`,
    };
};

// ==============================
// Interfaces cho response từ Telegram API
// ==============================
interface TelegramPhotoSize {
    file_id: string;
    file_unique_id: string;
    width: number;
    height: number;
    file_size?: number;
}

interface TelegramSendResponse {
    ok: boolean;
    result?: {
        message_id: number;
        photo?: TelegramPhotoSize[];
        animation?: {
            file_id: string;
            file_unique_id: string;
        };
        document?: {
            file_id: string;
            file_unique_id: string;
            file_name?: string;
            mime_type?: string;
            file_size?: number;
        };
    };
    description?: string;
}

interface TelegramGetFileResponse {
    ok: boolean;
    result?: {
        file_id: string;
        file_unique_id: string;
        file_size?: number;
        file_path?: string;
    };
    description?: string;
}

interface TelegramDeleteResponse {
    ok: boolean;
    result?: boolean;
    description?: string;
}

// ==============================
// Upload ảnh hoặc file lên Telegram
// ==============================
export const uploadToTelegram = async (
    buffer: Buffer,
    filename: string,
    mimetype: string,
    asDocument: boolean = false
): Promise<{ file_id: string; file_unique_id: string; message_id: number }> => {
    const { chatId, apiUrl } = getTelegramEndpoints();

    const formData = new FormData();
    formData.append('chat_id', chatId);

    const blob = new Blob([new Uint8Array(buffer)], { type: mimetype });
    const endpoint = asDocument ? 'sendDocument' : 'sendPhoto';
    const fieldName = asDocument ? 'document' : 'photo';
    formData.append(fieldName, blob, filename);

    const response = await fetch(`${apiUrl}/${endpoint}`, {
        method: 'POST',
        body: formData,
    });

    const data = (await response.json()) as TelegramSendResponse;

    if (!data.ok || !data.result) {
        console.error(`❌ Telegram ${endpoint} error:`, data.description);
        throw new ApiError(
            500,
            `Upload file lên Telegram thất bại: ${data.description || 'Unknown error'}`
        );
    }

    if (asDocument) {
        const doc = data.result.document;
        if (!doc) {
            throw new ApiError(500, 'Upload file lên Telegram thất bại: Không nhận được document');
        }
        return {
            file_id: doc.file_id,
            file_unique_id: doc.file_unique_id,
            message_id: data.result.message_id,
        };
    }

    if (data.result.photo && data.result.photo.length > 0) {
        const photo = data.result.photo[data.result.photo.length - 1];
        return {
            file_id: photo.file_id,
            file_unique_id: photo.file_unique_id,
            message_id: data.result.message_id,
        };
    }

    // Telegram có thể trả về animation hoặc document khi gửi GIF qua sendPhoto
    const fallbackFile = data.result.animation || data.result.document;
    if (fallbackFile) {
        return {
            file_id: fallbackFile.file_id,
            file_unique_id: fallbackFile.file_unique_id,
            message_id: data.result.message_id,
        };
    }

    throw new ApiError(500, 'Upload ảnh lên Telegram thất bại: Không nhận được dữ liệu file');
};

// ==============================
// Xóa message chứa file trên Telegram
// ==============================
export const deleteFromTelegram = async (
    messageId: number
): Promise<{ deletedFromTelegram: boolean; warning?: string }> => {
    const { chatId, apiUrl } = getTelegramEndpoints();

    const response = await fetch(`${apiUrl}/deleteMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: chatId,
            message_id: messageId,
        }),
    });

    const data = (await response.json()) as TelegramDeleteResponse;

    if (!data.ok) {
        // Telegram giới hạn xóa tin nhắn cũ hơn 48h hoặc tin nhắn đã bị xóa trước đó
        console.warn('⚠️ Telegram deleteMessage warning:', data.description);
        return {
            deletedFromTelegram: false,
            warning: data.description || 'Không thể xóa tin nhắn trên Telegram',
        };
    }

    return { deletedFromTelegram: true };
};

// ==============================
// Lấy URL download tạm thời từ file_id
// ==============================
export const getFileUrl = async (fileId: string): Promise<string> => {
    const { apiUrl, fileApiUrl } = getTelegramEndpoints();

    const response = await fetch(`${apiUrl}/getFile?file_id=${encodeURIComponent(fileId)}`);
    const data = (await response.json()) as TelegramGetFileResponse;

    if (!data.ok || !data.result?.file_path) {
        throw new ApiError(
            404,
            `Không tìm thấy file trên Telegram: ${data.description || 'Unknown error'}`
        );
    }

    return `${fileApiUrl}/${data.result.file_path}`;
};

// ==============================
// Download file từ Telegram → trả về Buffer
// ==============================
export const downloadFile = async (
    fileId: string
): Promise<{ buffer: Buffer; contentType: string }> => {
    const fileUrl = await getFileUrl(fileId);
    const response = await fetch(fileUrl);

    if (!response.ok) {
        throw new ApiError(500, 'Download file từ Telegram thất bại');
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return { buffer, contentType };
};
