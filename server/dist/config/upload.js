"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isImageFile = exports.validateFileType = exports.createFileUrl = exports.getFileInfo = exports.fileExists = exports.deleteFile = exports.uploadAvatar = exports.avatarUpload = exports.uploadMultiple = exports.uploadSingle = exports.upload = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const AppError_1 = require("../utils/errors/AppError");
// 确保上传目录存在
const ensureUploadDir = (dir) => {
    if (!fs_1.default.existsSync(dir)) {
        fs_1.default.mkdirSync(dir, { recursive: true });
    }
};
// 创建上传目录结构
const uploadsDir = path_1.default.join(process.cwd(), 'uploads');
const profilePicturesDir = path_1.default.join(uploadsDir, 'profile-pictures');
const trainingImagesDir = path_1.default.join(uploadsDir, 'training-images');
const progressPhotosDir = path_1.default.join(uploadsDir, 'progress-photos');
const documentsDir = path_1.default.join(uploadsDir, 'documents');
// 确保所有目录存在
ensureUploadDir(profilePicturesDir);
ensureUploadDir(trainingImagesDir);
ensureUploadDir(progressPhotosDir);
ensureUploadDir(documentsDir);
// 根据文件类型选择存储目录
const getDestinationFolder = (fileType) => {
    switch (fileType) {
        case 'profile_picture':
            return profilePicturesDir;
        case 'training_image':
            return trainingImagesDir;
        case 'progress_photo':
            return progressPhotosDir;
        case 'document':
            return documentsDir;
        default:
            return uploadsDir;
    }
};
// 生成唯一文件名
const generateFileName = (originalName) => {
    const timestamp = Date.now();
    const randomSuffix = Math.round(Math.random() * 1E9);
    const extension = path_1.default.extname(originalName);
    return `${timestamp}-${randomSuffix}${extension}`;
};
// Multer 存储配置
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        const fileType = req.body.fileType || 'document';
        const destinationFolder = getDestinationFolder(fileType);
        cb(null, destinationFolder);
    },
    filename: (req, file, cb) => {
        const fileName = generateFileName(file.originalname);
        cb(null, fileName);
    }
});
// 文件过滤器
const fileFilter = (req, file, cb) => {
    // 允许的 MIME 类型
    const allowedMimeTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'text/plain',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new AppError_1.AppError(`File type ${file.mimetype} is not allowed. Allowed types: ${allowedMimeTypes.join(', ')}`, 400, 'INVALID_FILE_TYPE'));
    }
};
// 文件大小限制配置
const limits = {
    fileSize: 50 * 1024 * 1024, // 50MB
    files: 5 // 最多5个文件
};
// 基本上传配置
exports.upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits
});
// 单文件上传中间件
const uploadSingle = (fieldName = 'file') => {
    return exports.upload.single(fieldName);
};
exports.uploadSingle = uploadSingle;
// 多文件上传中间件
const uploadMultiple = (fieldName = 'files', maxCount = 5) => {
    return exports.upload.array(fieldName, maxCount);
};
exports.uploadMultiple = uploadMultiple;
// 头像上传专用配置（更严格的限制）
const avatarStorage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, profilePicturesDir);
    },
    filename: (req, file, cb) => {
        const fileName = generateFileName(file.originalname);
        cb(null, fileName);
    }
});
const avatarFileFilter = (req, file, cb) => {
    // 头像只允许图片
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new AppError_1.AppError(`Profile picture must be an image. Allowed types: ${allowedMimeTypes.join(', ')}`, 400, 'INVALID_AVATAR_TYPE'));
    }
};
const avatarLimits = {
    fileSize: 5 * 1024 * 1024, // 5MB for avatars
    files: 1
};
// 头像上传配置
exports.avatarUpload = (0, multer_1.default)({
    storage: avatarStorage,
    fileFilter: avatarFileFilter,
    limits: avatarLimits
});
// 头像上传中间件
exports.uploadAvatar = exports.avatarUpload.single('avatar');
// 工具函数：删除文件
const deleteFile = (filePath) => {
    return new Promise((resolve, reject) => {
        fs_1.default.unlink(filePath, (err) => {
            if (err && err.code !== 'ENOENT') {
                reject(err);
            }
            else {
                resolve();
            }
        });
    });
};
exports.deleteFile = deleteFile;
// 工具函数：检查文件是否存在
const fileExists = (filePath) => {
    return fs_1.default.existsSync(filePath);
};
exports.fileExists = fileExists;
// 工具函数：获取文件信息
const getFileInfo = (filePath) => {
    return new Promise((resolve) => {
        fs_1.default.stat(filePath, (err, stats) => {
            if (err) {
                resolve(null);
            }
            else {
                resolve(stats);
            }
        });
    });
};
exports.getFileInfo = getFileInfo;
// 工具函数：创建文件URL
const createFileUrl = (filePath, baseUrl) => {
    const base = baseUrl || process.env.BASE_URL || 'http://localhost:3000';
    const relativePath = path_1.default.relative(process.cwd(), filePath);
    return `${base}/${relativePath.replace(/\\/g, '/')}`;
};
exports.createFileUrl = createFileUrl;
// 文件类型验证器
const validateFileType = (fileType) => {
    const validTypes = ['profile_picture', 'training_image', 'progress_photo', 'document'];
    return validTypes.includes(fileType);
};
exports.validateFileType = validateFileType;
// 图片文件验证器
const isImageFile = (mimetype) => {
    return mimetype.startsWith('image/');
};
exports.isImageFile = isImageFile;
