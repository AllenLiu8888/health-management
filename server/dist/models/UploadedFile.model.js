"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadedFile = void 0;
const mongoose_1 = require("mongoose");
const uploadedFileSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required'],
        index: true
    },
    originalName: {
        type: String,
        required: [true, 'Original filename is required'],
        trim: true,
        maxlength: [255, 'Original filename cannot exceed 255 characters']
    },
    filename: {
        type: String,
        required: [true, 'Filename is required'],
        unique: true,
        trim: true,
        maxlength: [255, 'Filename cannot exceed 255 characters']
    },
    mimetype: {
        type: String,
        required: [true, 'MIME type is required'],
        enum: {
            values: [
                'image/jpeg',
                'image/png',
                'image/gif',
                'image/webp',
                'application/pdf',
                'text/plain',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ],
            message: '{VALUE} is not a supported file type'
        }
    },
    size: {
        type: Number,
        required: [true, 'File size is required'],
        min: [1, 'File size must be greater than 0'],
        max: [50 * 1024 * 1024, 'File size cannot exceed 50MB'] // 50MB limit
    },
    path: {
        type: String,
        required: [true, 'File path is required'],
        trim: true
    },
    url: {
        type: String,
        required: [true, 'File URL is required'],
        trim: true
    },
    fileType: {
        type: String,
        required: [true, 'File type is required'],
        enum: {
            values: ['profile_picture', 'training_image', 'progress_photo', 'document'],
            message: '{VALUE} is not a valid file type'
        },
        index: true
    },
    metadata: {
        width: {
            type: Number,
            min: [1, 'Width must be greater than 0']
        },
        height: {
            type: Number,
            min: [1, 'Height must be greater than 0']
        },
        description: {
            type: String,
            trim: true,
            maxlength: [500, 'Description cannot exceed 500 characters']
        },
        tags: {
            type: [String],
            validate: {
                validator: function (v) {
                    return !v || v.length <= 10;
                },
                message: 'Cannot have more than 10 tags'
            }
        }
    },
    isActive: {
        type: Boolean,
        default: true,
        index: true
    }
}, {
    timestamps: true,
    collection: 'uploaded_files'
});
// 复合索引
uploadedFileSchema.index({ userId: 1, fileType: 1 });
uploadedFileSchema.index({ userId: 1, createdAt: -1 });
uploadedFileSchema.index({ isActive: 1, createdAt: -1 });
// 静态方法：根据用户和文件类型查找文件
uploadedFileSchema.statics.findByUserAndType = function (userId, fileType) {
    return this.find({
        userId,
        fileType,
        isActive: true
    }).sort({ createdAt: -1 });
};
// 静态方法：清理用户的旧头像（保留最新的）
uploadedFileSchema.statics.cleanupOldProfilePictures = async function (userId) {
    const files = await this.find({
        userId,
        fileType: 'profile_picture',
        isActive: true
    }).sort({ createdAt: -1 }).skip(1);
    if (files.length > 0) {
        const fileIds = files.map((file) => file._id);
        await this.updateMany({ _id: { $in: fileIds } }, { isActive: false });
    }
    return files.length;
};
// 实例方法：生成完整的文件URL
uploadedFileSchema.methods.getFullUrl = function () {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}${this.url}`;
};
// 实例方法：检查文件是否为图片
uploadedFileSchema.methods.isImage = function () {
    return this.mimetype.startsWith('image/');
};
// 虚拟字段：文件大小（格式化）
uploadedFileSchema.virtual('formattedSize').get(function () {
    const bytes = this.size;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0)
        return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
});
// 确保虚拟字段在JSON中显示
uploadedFileSchema.set('toJSON', { virtuals: true });
uploadedFileSchema.set('toObject', { virtuals: true });
// 中间件：删除文件前的验证
uploadedFileSchema.pre('deleteOne', { document: true, query: false }, async function () {
    // 这里可以添加实际删除物理文件的逻辑
    console.log(`File ${this.filename} is being deleted`);
});
exports.UploadedFile = (0, mongoose_1.model)('UploadedFile', uploadedFileSchema);
