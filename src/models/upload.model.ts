// models/upload.model.ts
// Schema Upload — Lưu metadata file đã upload qua Telegram Bot Storage

import mongoose, { Schema, Document } from 'mongoose';

export type UploadFileType = 'image' | 'file';

export interface IUpload extends Document {
    fileId: string;
    fileUniqueId: string;
    messageId: number;
    originalName: string;
    mimetype: string;
    size: number;
    url: string;
    fileType: UploadFileType;
    uploadedBy: mongoose.Types.ObjectId;
    isDeleted: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const uploadSchema = new Schema<IUpload>(
    {
        fileId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        fileUniqueId: {
            type: String,
            required: true,
        },
        messageId: {
            type: Number,
            required: true,
        },
        originalName: {
            type: String,
            required: true,
        },
        mimetype: {
            type: String,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
        url: {
            type: String,
            required: true,
        },
        fileType: {
            type: String,
            enum: ['image', 'file'],
            default: 'image',
        },
        uploadedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        isDeleted: {
            type: Boolean,
            default: false,
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

const Upload = mongoose.model<IUpload>('Upload', uploadSchema);
export default Upload;
