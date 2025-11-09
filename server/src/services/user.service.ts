import { User, IUser } from '../models/User.model';
import { CreateUserDTO, UpdateUserDTO, UserResponseDTO } from '../types/user.types';
import { AppError } from '../utils/errors/AppError';
import { logger } from '../utils/logger';

export class UserService {
  static async createUser(userData: CreateUserDTO): Promise<UserResponseDTO> {
    try {
      const user = await User.createUser(userData);
      logger.info('New user created', { userId: user._id, email: user.email });
      return this.toResponseDTO(user);
    } catch (error: any) {
      if (error.code === 11000) {
        throw new AppError('该邮箱已被注册', 400, 'EMAIL_EXISTS');
      }
      if (error.message === '该邮箱已被注册') {
        throw new AppError(error.message, 400, 'EMAIL_EXISTS');
      }
      logger.error('Error creating user', { error: error.message, userData });
      throw error;
    }
  }

  static async getUserById(id: string): Promise<UserResponseDTO | null> {
    try {
      const user = await User.findById(id);
      if (!user) return null;

      return this.toResponseDTO(user);
    } catch (error: any) {
      logger.error('Error getting user by ID', { error: error.message, userId: id });
      throw new AppError('获取用户信息失败', 500, 'USER_FETCH_ERROR');
    }
  }

  static async getUserByEmail(email: string): Promise<IUser | null> {
    try {
      const user = await User.findByEmail(email);
      if (user) {
        return await User.findById(user._id).select('+password');
      }
      return null;
    } catch (error: any) {
      logger.error('Error getting user by email', { error: error.message, email });
      throw new AppError('获取用户信息失败', 500, 'USER_FETCH_ERROR');
    }
  }

  static async updateUser(id: string, updateData: UpdateUserDTO): Promise<UserResponseDTO | null> {
    try {
      const user = await User.findByIdAndUpdate(
        id,
        { $set: updateData },
        { new: true, runValidators: true }
      );

      if (!user) return null;

      logger.info('User updated', { userId: id, updateData });
      return this.toResponseDTO(user);
    } catch (error: any) {
      logger.error('Error updating user', { error: error.message, userId: id, updateData });
      throw new AppError('更新用户信息失败', 500, 'USER_UPDATE_ERROR');
    }
  }

  static async deleteUser(id: string): Promise<boolean> {
    try {
      const result = await User.findByIdAndDelete(id);

      if (result) {
        logger.info('User deleted', { userId: id });
      }

      return !!result;
    } catch (error: any) {
      logger.error('Error deleting user', { error: error.message, userId: id });
      throw new AppError('删除用户失败', 500, 'USER_DELETE_ERROR');
    }
  }

  static async verifyEmail(id: string): Promise<UserResponseDTO | null> {
    try {
      const user = await User.findByIdAndUpdate(
        id,
        { isEmailVerified: true },
        { new: true }
      );

      if (!user) return null;

      logger.info('User email verified', { userId: id });
      return this.toResponseDTO(user);
    } catch (error: any) {
      logger.error('Error verifying user email', { error: error.message, userId: id });
      throw new AppError('邮箱验证失败', 500, 'EMAIL_VERIFY_ERROR');
    }
  }

  static async updateLastLogin(id: string): Promise<void> {
    try {
      await User.findByIdAndUpdate(id, { lastLoginAt: new Date() });
      logger.debug('User last login updated', { userId: id });
    } catch (error: any) {
      logger.error('Error updating last login', { error: error.message, userId: id });
      // 不抛出错误，因为这是非关键性操作
    }
  }

  static async changePassword(id: string, currentPassword: string, newPassword: string): Promise<boolean> {
    try {
      const user = await User.findById(id).select('+password');

      if (!user) {
        throw new AppError('用户不存在', 404, 'USER_NOT_FOUND');
      }

      // 验证当前密码
      const isPasswordValid = await user.comparePassword(currentPassword);
      if (!isPasswordValid) {
        throw new AppError('当前密码不正确', 401, 'INVALID_PASSWORD');
      }

      // 更新密码
      user.password = newPassword;
      await user.save();

      logger.info('User password changed', { userId: id });
      return true;
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      logger.error('Error changing password', { error: error.message, userId: id });
      throw new AppError('修改密码失败', 500, 'PASSWORD_CHANGE_ERROR');
    }
  }

  static async validateUserCredentials(email: string, password: string): Promise<IUser | null> {
    try {
      const user = await User.findByEmail(email);
      if (!user) {
        return null;
      }

      // 获取包含密码的用户记录
      const userWithPassword = await User.findById(user._id).select('+password');
      if (!userWithPassword) {
        return null;
      }

      const isPasswordValid = await userWithPassword.comparePassword(password);

      if (!isPasswordValid) {
        return null;
      }

      return userWithPassword;
    } catch (error: any) {
      logger.error('Error validating user credentials', { error: error.message, email });
      throw new AppError('验证用户凭证失败', 500, 'CREDENTIAL_VALIDATION_ERROR');
    }
  }

  static async getUserCount(): Promise<number> {
    try {
      return await User.countDocuments();
    } catch (error: any) {
      logger.error('Error counting users', { error: error.message });
      throw new AppError('获取用户数量失败', 500, 'USER_COUNT_ERROR');
    }
  }

  static async getUserList(
    page: number = 1,
    limit: number = 10,
    filter: any = {}
  ): Promise<{ users: UserResponseDTO[]; total: number; page: number; pages: number }> {
    try {
      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        User.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        User.countDocuments(filter)
      ]);

      const pages = Math.ceil(total / limit);

      return {
        users: users.map(user => this.toResponseDTO(user)),
        total,
        page,
        pages
      };
    } catch (error: any) {
      logger.error('Error getting user list', { error: error.message, filter, page, limit });
      throw new AppError('获取用户列表失败', 500, 'USER_LIST_ERROR');
    }
  }

  // 私有方法：转换为响应 DTO
  private static toResponseDTO(user: IUser): UserResponseDTO {
    const userObject = user.toJSON() as any;

    return {
      id: (user._id as any).toString(),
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