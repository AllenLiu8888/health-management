"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const User_model_1 = require("../models/User.model");
const AppError_1 = require("../utils/errors/AppError");
const logger_1 = require("../utils/logger");
class UserService {
    static async createUser(userData) {
        try {
            const user = await User_model_1.User.createUser(userData);
            logger_1.logger.info('New user created', { userId: user._id, email: user.email });
            return this.toResponseDTO(user);
        }
        catch (error) {
            if (error.code === 11000) {
                throw new AppError_1.AppError('该邮箱已被注册', 400, 'EMAIL_EXISTS');
            }
            if (error.message === '该邮箱已被注册') {
                throw new AppError_1.AppError(error.message, 400, 'EMAIL_EXISTS');
            }
            logger_1.logger.error('Error creating user', { error: error.message, userData });
            throw error;
        }
    }
    static async getUserById(id) {
        try {
            const user = await User_model_1.User.findById(id);
            if (!user)
                return null;
            return this.toResponseDTO(user);
        }
        catch (error) {
            logger_1.logger.error('Error getting user by ID', { error: error.message, userId: id });
            throw new AppError_1.AppError('获取用户信息失败', 500, 'USER_FETCH_ERROR');
        }
    }
    static async getUserByEmail(email) {
        try {
            const user = await User_model_1.User.findByEmail(email);
            if (user) {
                return await User_model_1.User.findById(user._id).select('+password');
            }
            return null;
        }
        catch (error) {
            logger_1.logger.error('Error getting user by email', { error: error.message, email });
            throw new AppError_1.AppError('获取用户信息失败', 500, 'USER_FETCH_ERROR');
        }
    }
    static async updateUser(id, updateData) {
        try {
            const user = await User_model_1.User.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true });
            if (!user)
                return null;
            logger_1.logger.info('User updated', { userId: id, updateData });
            return this.toResponseDTO(user);
        }
        catch (error) {
            logger_1.logger.error('Error updating user', { error: error.message, userId: id, updateData });
            throw new AppError_1.AppError('更新用户信息失败', 500, 'USER_UPDATE_ERROR');
        }
    }
    static async deleteUser(id) {
        try {
            const result = await User_model_1.User.findByIdAndDelete(id);
            if (result) {
                logger_1.logger.info('User deleted', { userId: id });
            }
            return !!result;
        }
        catch (error) {
            logger_1.logger.error('Error deleting user', { error: error.message, userId: id });
            throw new AppError_1.AppError('删除用户失败', 500, 'USER_DELETE_ERROR');
        }
    }
    static async verifyEmail(id) {
        try {
            const user = await User_model_1.User.findByIdAndUpdate(id, { isEmailVerified: true }, { new: true });
            if (!user)
                return null;
            logger_1.logger.info('User email verified', { userId: id });
            return this.toResponseDTO(user);
        }
        catch (error) {
            logger_1.logger.error('Error verifying user email', { error: error.message, userId: id });
            throw new AppError_1.AppError('邮箱验证失败', 500, 'EMAIL_VERIFY_ERROR');
        }
    }
    static async updateLastLogin(id) {
        try {
            await User_model_1.User.findByIdAndUpdate(id, { lastLoginAt: new Date() });
            logger_1.logger.debug('User last login updated', { userId: id });
        }
        catch (error) {
            logger_1.logger.error('Error updating last login', { error: error.message, userId: id });
            // 不抛出错误，因为这是非关键性操作
        }
    }
    static async changePassword(id, currentPassword, newPassword) {
        try {
            const user = await User_model_1.User.findById(id).select('+password');
            if (!user) {
                throw new AppError_1.AppError('用户不存在', 404, 'USER_NOT_FOUND');
            }
            // 验证当前密码
            const isPasswordValid = await user.comparePassword(currentPassword);
            if (!isPasswordValid) {
                throw new AppError_1.AppError('当前密码不正确', 401, 'INVALID_PASSWORD');
            }
            // 更新密码
            user.password = newPassword;
            await user.save();
            logger_1.logger.info('User password changed', { userId: id });
            return true;
        }
        catch (error) {
            if (error instanceof AppError_1.AppError)
                throw error;
            logger_1.logger.error('Error changing password', { error: error.message, userId: id });
            throw new AppError_1.AppError('修改密码失败', 500, 'PASSWORD_CHANGE_ERROR');
        }
    }
    static async validateUserCredentials(email, password) {
        try {
            const user = await User_model_1.User.findByEmail(email);
            if (!user) {
                return null;
            }
            // 获取包含密码的用户记录
            const userWithPassword = await User_model_1.User.findById(user._id).select('+password');
            if (!userWithPassword) {
                return null;
            }
            const isPasswordValid = await userWithPassword.comparePassword(password);
            if (!isPasswordValid) {
                return null;
            }
            return userWithPassword;
        }
        catch (error) {
            logger_1.logger.error('Error validating user credentials', { error: error.message, email });
            throw new AppError_1.AppError('验证用户凭证失败', 500, 'CREDENTIAL_VALIDATION_ERROR');
        }
    }
    static async getUserCount() {
        try {
            return await User_model_1.User.countDocuments();
        }
        catch (error) {
            logger_1.logger.error('Error counting users', { error: error.message });
            throw new AppError_1.AppError('获取用户数量失败', 500, 'USER_COUNT_ERROR');
        }
    }
    static async getUserList(page = 1, limit = 10, filter = {}) {
        try {
            const skip = (page - 1) * limit;
            const [users, total] = await Promise.all([
                User_model_1.User.find(filter)
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit),
                User_model_1.User.countDocuments(filter)
            ]);
            const pages = Math.ceil(total / limit);
            return {
                users: users.map(user => this.toResponseDTO(user)),
                total,
                page,
                pages
            };
        }
        catch (error) {
            logger_1.logger.error('Error getting user list', { error: error.message, filter, page, limit });
            throw new AppError_1.AppError('获取用户列表失败', 500, 'USER_LIST_ERROR');
        }
    }
    // 私有方法：转换为响应 DTO
    static toResponseDTO(user) {
        const userObject = user.toJSON();
        return {
            id: user._id.toString(),
            email: user.email,
            profile: user.profile || {},
            settings: user.settings || {
                weightUnit: 'kg',
                heightUnit: 'cm',
                timezone: 'UTC',
                language: 'zh-CN'
            },
            isEmailVerified: user.isEmailVerified,
            displayName: userObject.displayName || user.email.split('@')[0],
            lastLoginAt: user.lastLoginAt,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }
}
exports.UserService = UserService;
