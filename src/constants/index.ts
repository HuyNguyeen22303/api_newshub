// constants/index.ts
// Tập trung tất cả hằng số toàn cục, enum values

// ==============================
// News Categories — String enum
// ==============================
export const NEWS_CATEGORIES = [
    'technology',
    'sports',
    'business',
    'entertainment',
    'health',
    'science',
    'politics',
    'world',
    'education',
    'lifestyle',
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

// ==============================
// News Status
// ==============================
export const NEWS_STATUS = ['draft', 'pending', 'published', 'rejected', 'archived'] as const;
export type NewsStatus = (typeof NEWS_STATUS)[number];

// ==============================
// News Sort Fields (whitelist cho query sortBy)
// ==============================
export const NEWS_SORT_FIELDS = ['createdAt', 'updatedAt', 'publishedAt', 'viewCount', 'title'] as const;
export type NewsSortField = (typeof NEWS_SORT_FIELDS)[number];

// ==============================
// User Roles
// ==============================
export const USER_ROLES = ['user', 'admin', 'editor', 'reporter'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// ==============================
// Pagination Defaults
// ==============================
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
} as const;

// ==============================
// Upload Constants
// ==============================
export const UPLOAD_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const UPLOAD_MAX_FILES_COUNT = 10;

export const ALLOWED_IMAGE_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
] as const;

export const ALLOWED_FILE_MIME_TYPES = [
    ...ALLOWED_IMAGE_MIME_TYPES,
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/x-zip-compressed',
] as const;
