import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';
import { AppError } from '../utils/errors/AppError';

// 确保上传目录存在
const ensureUploadDir = (dir: string) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// 创建上传目录结构
const uploadsDir = path.join(process.cwd(), 'uploads');
const profilePicturesDir = path.join(uploadsDir, 'profile-pictures');
const trainingImagesDir = path.join(uploadsDir, 'training-images');
const progressPhotosDir = path.join(uploadsDir, 'progress-photos');
const documentsDir = path.join(uploadsDir, 'documents');

// 确保所有目录存在
ensureUploadDir(profilePicturesDir);
ensureUploadDir(trainingImagesDir);
ensureUploadDir(progressPhotosDir);
ensureUploadDir(documentsDir);

// 根据文件类型选择存储目录
const getDestinationFolder = (fileType: string): string => {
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
const generateFileName = (originalName: string): string => {
  const timestamp = Date.now();
  const randomSuffix = Math.round(Math.random() * 1E9);
  const extension = path.extname(originalName);
  return `${timestamp}-${randomSuffix}${extension}`;
};

// Multer 存储配置
const storage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb) => {
    const fileType = req.body.fileType || 'document';
    const destinationFolder = getDestinationFolder(fileType);
    cb(null, destinationFolder);
  },
  filename: (req: Request, file: Express.Multer.File, cb) => {
    const fileName = generateFileName(file.originalname);
    cb(null, fileName);
  }
});

// 文件过滤器
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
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
  } else {
    cb(new AppError(
      `File type ${file.mimetype} is not allowed. Allowed types: ${allowedMimeTypes.join(', ')}`,
      400,
      'INVALID_FILE_TYPE'
    ));
  }
};

// 文件大小限制配置
const limits = {
  fileSize: 50 * 1024 * 1024, // 50MB
  files: 5 // 最多5个文件
};

// 基本上传配置
export const upload = multer({
  storage,
  fileFilter,
  limits
});

// 单文件上传中间件
export const uploadSingle = (fieldName: string = 'file') => {
  return upload.single(fieldName);
};

// 多文件上传中间件
export const uploadMultiple = (fieldName: string = 'files', maxCount: number = 5) => {
  return upload.array(fieldName, maxCount);
};

// 头像上传专用配置（更严格的限制）
const avatarStorage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb) => {
    cb(null, profilePicturesDir);
  },
  filename: (req: Request, file: Express.Multer.File, cb) => {
    const fileName = generateFileName(file.originalname);
    cb(null, fileName);
  }
});

const avatarFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // 头像只允许图片
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(
      `Profile picture must be an image. Allowed types: ${allowedMimeTypes.join(', ')}`,
      400,
      'INVALID_AVATAR_TYPE'
    ));
  }
};

const avatarLimits = {
  fileSize: 5 * 1024 * 1024, // 5MB for avatars
  files: 1
};

// 头像上传配置
export const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: avatarLimits
});

// 头像上传中间件
export const uploadAvatar = avatarUpload.single('avatar');

// 工具函数：删除文件
export const deleteFile = (filePath: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    fs.unlink(filePath, (err) => {
      if (err && err.code !== 'ENOENT') {
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

// 工具函数：检查文件是否存在
export const fileExists = (filePath: string): boolean => {
  return fs.existsSync(filePath);
};

// 工具函数：获取文件信息
export const getFileInfo = (filePath: string): Promise<fs.Stats | null> => {
  return new Promise((resolve) => {
    fs.stat(filePath, (err, stats) => {
      if (err) {
        resolve(null);
      } else {
        resolve(stats);
      }
    });
  });
};

// 工具函数：创建文件URL
export const createFileUrl = (filePath: string, baseUrl?: string): string => {
  const base = baseUrl || process.env.BASE_URL || 'http://localhost:3000';
  const relativePath = path.relative(process.cwd(), filePath);
  return `${base}/${relativePath.replace(/\\/g, '/')}`;
};

// 文件类型验证器
export const validateFileType = (fileType: string): boolean => {
  const validTypes = ['profile_picture', 'training_image', 'progress_photo', 'document'];
  return validTypes.includes(fileType);
};

// 图片文件验证器
export const isImageFile = (mimetype: string): boolean => {
  return mimetype.startsWith('image/');
};