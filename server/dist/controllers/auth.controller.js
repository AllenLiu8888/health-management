"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_service_1 = require("../services/user.service");
const AppError_1 = require("../utils/errors/AppError");
const logger_1 = require("../utils/logger");
const environment_1 = require("../config/environment");
class AuthController {
    static async register(req, res) {
        try {
            const userData = req.body;
            const user = await user_service_1.UserService.createUser(userData);
            const token = AuthController.generateToken(user.id);
            const response = {
                user,
                token,
                expiresIn: '7d'
            };
            logger_1.logger.info('User registered successfully', {
                userId: user.id,
                email: user.email
            });
            res.status(201).json({
                success: true,
                message: '用户注册成功',
                data: response
            });
        }
        catch (error) {
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                logger_1.logger.error('Registration error', { error: error.message });
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'REGISTRATION_ERROR',
                        message: '注册失败，请稍后重试'
                    }
                });
            }
        }
    }
    static async login(req, res) {
        try {
            const { email, password } = req.body;
            const user = await user_service_1.UserService.validateUserCredentials(email, password);
            if (!user) {
                res.status(401).json({
                    success: false,
                    error: {
                        code: 'INVALID_CREDENTIALS',
                        message: '邮箱或密码不正确'
                    }
                });
                return;
            }
            await user_service_1.UserService.updateLastLogin(user._id.toString());
            const userResponse = await user_service_1.UserService.getUserById(user._id.toString());
            if (!userResponse) {
                throw new AppError_1.AppError('用户信息获取失败', 500, 'USER_FETCH_ERROR');
            }
            const token = AuthController.generateToken(user._id.toString());
            const response = {
                user: userResponse,
                token,
                expiresIn: '7d'
            };
            logger_1.logger.info('User logged in successfully', {
                userId: user._id.toString(),
                email: user.email
            });
            res.status(200).json({
                success: true,
                message: '登录成功',
                data: response
            });
        }
        catch (error) {
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                logger_1.logger.error('Login error', { error: error.message });
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'LOGIN_ERROR',
                        message: '登录失败，请稍后重试'
                    }
                });
            }
        }
    }
    static async logout(req, res) {
        try {
            const userId = req.user?.id;
            if (userId) {
                logger_1.logger.info('User logged out', { userId });
            }
            res.status(200).json({
                success: true,
                message: '退出登录成功'
            });
        }
        catch (error) {
            logger_1.logger.error('Logout error', { error: error.message });
            res.status(500).json({
                success: false,
                error: {
                    code: 'LOGOUT_ERROR',
                    message: '退出登录失败'
                }
            });
        }
    }
    static async getProfile(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                res.status(401).json({
                    success: false,
                    error: {
                        code: 'UNAUTHORIZED',
                        message: '未授权访问'
                    }
                });
                return;
            }
            const user = await user_service_1.UserService.getUserById(userId);
            if (!user) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'USER_NOT_FOUND',
                        message: '用户不存在'
                    }
                });
                return;
            }
            res.status(200).json({
                success: true,
                data: user
            });
        }
        catch (error) {
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                logger_1.logger.error('Get profile error', { error: error.message });
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'PROFILE_ERROR',
                        message: '获取用户信息失败'
                    }
                });
            }
        }
    }
    static async changePassword(req, res) {
        try {
            const userId = req.user?.id;
            const { currentPassword, newPassword } = req.body;
            if (!userId) {
                res.status(401).json({
                    success: false,
                    error: {
                        code: 'UNAUTHORIZED',
                        message: '未授权访问'
                    }
                });
                return;
            }
            const success = await user_service_1.UserService.changePassword(userId, currentPassword, newPassword);
            if (success) {
                res.status(200).json({
                    success: true,
                    message: '密码修改成功'
                });
            }
            else {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'PASSWORD_CHANGE_FAILED',
                        message: '密码修改失败'
                    }
                });
            }
        }
        catch (error) {
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                logger_1.logger.error('Change password error', { error: error.message });
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'PASSWORD_CHANGE_ERROR',
                        message: '密码修改失败，请稍后重试'
                    }
                });
            }
        }
    }
    static async verifyEmail(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                res.status(401).json({
                    success: false,
                    error: {
                        code: 'UNAUTHORIZED',
                        message: '未授权访问'
                    }
                });
                return;
            }
            const user = await user_service_1.UserService.verifyEmail(userId);
            if (!user) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'USER_NOT_FOUND',
                        message: '用户不存在'
                    }
                });
                return;
            }
            res.status(200).json({
                success: true,
                message: '邮箱验证成功',
                data: user
            });
        }
        catch (error) {
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                logger_1.logger.error('Email verification error', { error: error.message });
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'EMAIL_VERIFY_ERROR',
                        message: '邮箱验证失败，请稍后重试'
                    }
                });
            }
        }
    }
    static generateToken(userId) {
        return jsonwebtoken_1.default.sign({ userId }, environment_1.env.JWT_SECRET, {
            expiresIn: '7d',
            issuer: 'health-management-api',
            audience: 'health-management-client'
        });
    }
    static verifyToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, environment_1.env.JWT_SECRET, {
                issuer: 'health-management-api',
                audience: 'health-management-client'
            });
            return { userId: decoded.userId };
        }
        catch (error) {
            logger_1.logger.warn('Invalid token verification attempt', { error: error.message });
            return null;
        }
    }
}
exports.AuthController = AuthController;
