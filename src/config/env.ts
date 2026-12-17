// config/env.ts
// Đọc, validate và export tập trung tất cả biến môi trường

import 'dotenv/config';

const getRequiredEnv = (key: string): string => {
    const value = process.env[key];
    if (!value || !value.trim()) {
        throw new Error(`Biến môi trường bắt buộc "${key}" chưa được cấu hình trong file .env`);
    }
    return value.trim();
};

export const env = {
    port: Number(process.env.PORT) || 2727,
    nodeEnv: process.env.NODE_ENV || 'development',
    mongodbUri: getRequiredEnv('MONGODB_URI'),
    jwtSecret: getRequiredEnv('JWT_SECRET'),
    jwtRefreshSecret: getRequiredEnv('JWT_REFRESH_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN?.trim() || '',
    telegramChatId: process.env.TELEGRAM_CHAT_ID?.trim() || '',
} as const;

export default env;
