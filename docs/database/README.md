# 数据库设计文档

## 🎯 设计概述

健康管理系统采用 MongoDB 作为主要数据存储，基于文档型数据库的灵活性设计，适应健康数据的多样性和扩展性需求。

## 🏗 技术选型

### MongoDB 优势
- **灵活的数据模型**: 适应健康数据的多样性
- **水平扩展**: 支持大量用户数据存储
- **丰富的查询功能**: 支持复杂的健康数据分析
- **JSON 原生支持**: 与前端 JavaScript 无缝集成

### 相关技术
- **MongoDB 6.0+**: 数据库引擎
- **Mongoose 7.0+**: ODM (Object Document Mapping)
- **MongoDB Atlas**: 云数据库服务
- **MongoDB Compass**: 数据库管理工具

## 📊 数据模型设计

### 1. 用户集合 (users)

```typescript
interface User {
  _id: ObjectId;
  email: string;                    // 用户邮箱 (唯一)
  password: string;                 // 加密密码
  profile: {
    nickname?: string;              // 昵称
    gender?: 'male' | 'female' | 'other';
    age?: number;                   // 年龄
    height?: number;                // 身高 (cm)
    targetWeight?: number;          // 目标体重
  };
  settings: {
    weightUnit: 'kg' | 'lb';       // 体重单位
    heightUnit: 'cm' | 'inch';     // 身高单位
    timezone: string;              // 时区
    language: string;              // 语言
  };
  isEmailVerified: boolean;        // 邮箱验证状态
  lastLoginAt?: Date;              // 最后登录时间
  createdAt: Date;                 // 创建时间
  updatedAt: Date;                 // 更新时间
}
```

#### 索引设计
```javascript
// 唯一索引
db.users.createIndex({ email: 1 }, { unique: true });

// 查询索引
db.users.createIndex({ createdAt: 1 });
db.users.createIndex({ lastLoginAt: 1 });
```

### 2. 体重记录集合 (weights)

```typescript
interface Weight {
  _id: ObjectId;
  userId: ObjectId;                // 用户 ID (外键)
  weight: number;                  // 体重值
  date: Date;                      // 记录日期
  unit: 'kg' | 'lb';              // 单位
  notes?: string;                  // 备注
  createdAt: Date;
  updatedAt: Date;
}
```

#### 业务规则
- 每个用户每天只能有一条体重记录
- 新记录会覆盖同一天的旧记录

#### 索引设计
```javascript
// 复合唯一索引 (用户 + 日期)
db.weights.createIndex(
  { userId: 1, date: 1 }, 
  { unique: true }
);

// 查询优化索引
db.weights.createIndex({ userId: 1, createdAt: -1 });
```

### 3. 围度记录集合 (measurements)

```typescript
interface Measurement {
  _id: ObjectId;
  userId: ObjectId;
  date: Date;
  measurements: {
    chest?: number;                 // 胸围
    waist?: number;                 // 腰围
    hip?: number;                   // 臀围
    thigh?: number;                 // 大腿围
    arm?: number;                   // 上臂围
    forearm?: number;               // 前臂围
    calf?: number;                  // 小腿围
  };
  unit: 'cm' | 'inch';             // 单位
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### 业务规则
- 每个用户每天只能有一条围度记录
- 支持部分围度字段更新
- 围度值可选，灵活记录

#### 索引设计
```javascript
// 复合唯一索引
db.measurements.createIndex(
  { userId: 1, date: 1 }, 
  { unique: true }
);

// 查询索引
db.measurements.createIndex({ userId: 1, createdAt: -1 });
```

### 4. 训练记录集合 (trainings)

```typescript
interface Training {
  _id: ObjectId;
  userId: ObjectId;
  date: Date;
  exercise: string;                // 训练动作
  category: 'strength' | 'cardio' | 'flexibility';
  sets: Array<{
    setNumber: number;             // 组数
    reps: number;                  // 次数
    weight?: number;               // 重量
    duration?: number;             // 持续时间 (秒)
    distance?: number;             // 距离 (米)
    unit: 'kg' | 'lb' | 'km' | 'mile';
    restTime?: number;             // 休息时间 (秒)
  }>;
  totalDuration?: number;          // 总训练时长 (秒)
  caloriesBurned?: number;         // 消耗卡路里
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### 业务规则
- 每个用户每天可以有多条训练记录
- 支持不同类型的训练数据
- 灵活的组数和重复次数记录

#### 索引设计
```javascript
// 查询优化索引
db.trainings.createIndex({ userId: 1, date: -1 });
db.trainings.createIndex({ userId: 1, category: 1, date: -1 });
db.trainings.createIndex({ userId: 1, exercise: 1 });
db.trainings.createIndex({ createdAt: -1 });
```

### 5. 作息记录集合 (sleeps)

```typescript
interface Sleep {
  _id: ObjectId;
  userId: ObjectId;
  date: Date;                      // 记录日期
  bedTime: string;                 // 睡觉时间 (HH:MM)
  wakeTime: string;                // 起床时间 (HH:MM)
  duration: number;                // 睡眠时长 (分钟)
  quality: number;                 // 睡眠质量评分 (1-10)
  energyLevel: number;             // 精力水平 (1-10)
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### 业务规则
- 每个用户每天只能有一条作息记录
- 睡眠时长自动计算
- 评分范围 1-10

#### 索引设计
```javascript
// 复合唯一索引
db.sleeps.createIndex(
  { userId: 1, date: 1 }, 
  { unique: true }
);

// 查询索引
db.sleeps.createIndex({ userId: 1, createdAt: -1 });
```

### 6. 分享记录集合 (shares)

```typescript
interface Share {
  _id: ObjectId;
  userId: ObjectId;                // 分享者 ID
  shareId: string;                 // 分享链接 ID (唯一)
  title?: string;                  // 分享标题
  dataTypes: Array<'weight' | 'measurements' | 'training' | 'sleep'>;
  dateRange: {
    start: Date;                   // 开始日期
    end: Date;                     // 结束日期
  };
  settings: {
    isPublic: boolean;             // 是否公开
    allowComments: boolean;        // 允许评论
    showPersonalInfo: boolean;     // 显示个人信息
  };
  expiresAt?: Date;                // 过期时间
  viewCount: number;               // 查看次数
  isActive: boolean;               // 是否激活
  createdAt: Date;
  updatedAt: Date;
}
```

#### 业务规则
- 分享链接具有唯一的 shareId
- 支持设置过期时间
- 记录访问统计

#### 索引设计
```javascript
// 唯一索引
db.shares.createIndex({ shareId: 1 }, { unique: true });

// 查询索引
db.shares.createIndex({ userId: 1, createdAt: -1 });
db.shares.createIndex({ expiresAt: 1 });
db.shares.createIndex({ isActive: 1 });
```

## 🔗 数据关系设计

### 1. 用户与健康数据关系

```
User (1) -----> (N) Weight Records
User (1) -----> (N) Measurement Records
User (1) -----> (N) Training Records
User (1) -----> (N) Sleep Records
User (1) -----> (N) Share Records
```

### 2. 引用关系
- 所有健康数据通过 `userId` 字段关联到用户
- 使用 ObjectId 类型确保数据完整性
- 支持级联查询和聚合操作

### 3. 数据一致性
- 用户删除时需要清理相关健康数据
- 使用事务确保数据一致性（MongoDB 4.0+）

## 📈 聚合查询设计

### 1. 体重趋势分析

```javascript
// 获取用户最近30天体重趋势
db.weights.aggregate([
  {
    $match: {
      userId: ObjectId("..."),
      date: {
        $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      }
    }
  },
  {
    $sort: { date: 1 }
  },
  {
    $project: {
      date: 1,
      weight: 1,
      dayOfWeek: { $dayOfWeek: "$date" },
      weekOfYear: { $week: "$date" }
    }
  },
  {
    $group: {
      _id: "$weekOfYear",
      avgWeight: { $avg: "$weight" },
      minWeight: { $min: "$weight" },
      maxWeight: { $max: "$weight" },
      records: { $push: "$$ROOT" }
    }
  }
]);
```

### 2. 训练统计分析

```javascript
// 获取用户训练统计数据
db.trainings.aggregate([
  {
    $match: {
      userId: ObjectId("..."),
      date: {
        $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
      }
    }
  },
  {
    $group: {
      _id: {
        category: "$category",
        month: { $month: "$date" },
        year: { $year: "$date" }
      },
      totalSessions: { $sum: 1 },
      totalDuration: { $sum: "$totalDuration" },
      avgDuration: { $avg: "$totalDuration" },
      exercises: { $addToSet: "$exercise" }
    }
  },
  {
    $sort: { "_id.year": 1, "_id.month": 1 }
  }
]);
```

### 3. 综合健康报告

```javascript
// 生成用户健康数据综合报告
db.users.aggregate([
  {
    $match: { _id: ObjectId("...") }
  },
  {
    $lookup: {
      from: "weights",
      localField: "_id",
      foreignField: "userId",
      as: "weights",
      pipeline: [
        { $sort: { date: -1 } },
        { $limit: 30 }
      ]
    }
  },
  {
    $lookup: {
      from: "trainings",
      localField: "_id",
      foreignField: "userId",
      as: "trainings",
      pipeline: [
        {
          $match: {
            date: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            }
          }
        }
      ]
    }
  },
  {
    $project: {
      profile: 1,
      weightStats: {
        current: { $first: "$weights.weight" },
        change: {
          $subtract: [
            { $first: "$weights.weight" },
            { $last: "$weights.weight" }
          ]
        },
        recordCount: { $size: "$weights" }
      },
      trainingStats: {
        sessionCount: { $size: "$trainings" },
        totalDuration: { $sum: "$trainings.totalDuration" }
      }
    }
  }
]);
```

## 🔍 索引优化策略

### 1. 查询模式分析

#### 常见查询模式
1. **按用户查询**: 最频繁的查询模式
2. **按日期范围查询**: 时间序列数据分析
3. **按数据类型查询**: 不同健康数据维度
4. **统计聚合查询**: 数据分析和报告

### 2. 索引设计原则

#### 复合索引设计
```javascript
// 优先级：用户 ID -> 日期 -> 其他字段
{ userId: 1, date: -1 }          // 时间序列查询
{ userId: 1, category: 1, date: -1 } // 分类 + 时间查询
{ userId: 1, createdAt: -1 }     // 创建时间查询
```

#### 单字段索引
```javascript
{ email: 1 }                     // 用户登录查询
{ shareId: 1 }                   // 分享链接查询
{ expiresAt: 1 }                 // 过期数据清理
```

### 3. 索引监控

```javascript
// 查看索引使用统计
db.weights.getIndexStats();

// 分析查询执行计划
db.weights.find({ userId: ObjectId("...") }).explain("executionStats");

// 识别慢查询
db.setProfilingLevel(2, { slowms: 100 });
```

## 💾 数据存储优化

### 1. 文档大小控制

#### 避免过大文档
- 训练记录的 sets 数组控制在合理范围内
- 备注字段长度限制
- 定期清理过期数据

#### 文档结构优化
```javascript
// 好的设计 - 紧凑的数据结构
{
  userId: ObjectId("..."),
  date: ISODate("2024-01-15"),
  measurements: {
    chest: 95.5,
    waist: 78.0,
    hip: 88.5
  }
}

// 避免 - 冗余的嵌套结构
{
  userId: ObjectId("..."),
  date: ISODate("2024-01-15"),
  measurements: [
    { type: "chest", value: 95.5, unit: "cm" },
    { type: "waist", value: 78.0, unit: "cm" },
    { type: "hip", value: 88.5, unit: "cm" }
  ]
}
```

### 2. 数据分区策略

#### 按时间分区
```javascript
// 按年份分区的集合命名
weights_2024
weights_2025

// 或使用 MongoDB 的时间序列集合
db.createCollection("weights", {
  timeseries: {
    timeField: "date",
    metaField: "userId",
    granularity: "hours"
  }
});
```

### 3. 数据生命周期管理

#### TTL 索引设置
```javascript
// 自动清理过期的分享链接
db.shares.createIndex(
  { expiresAt: 1 }, 
  { expireAfterSeconds: 0 }
);

// 自动清理临时数据
db.temp_data.createIndex(
  { createdAt: 1 }, 
  { expireAfterSeconds: 86400 } // 24小时后过期
);
```

## 🛡 数据安全策略

### 1. 访问控制

#### 数据库用户权限
```javascript
// 创建应用程序用户
db.createUser({
  user: "health_app",
  pwd: "secure_password",
  roles: [
    {
      role: "readWrite",
      db: "health_management"
    }
  ]
});

// 只读用户 (用于数据分析)
db.createUser({
  user: "health_reader",
  pwd: "reader_password", 
  roles: [
    {
      role: "read",
      db: "health_management"
    }
  ]
});
```

### 2. 数据加密

#### 字段级加密 (可选)
```javascript
// 敏感字段加密存储
{
  userId: ObjectId("..."),
  encryptedNotes: {
    $encrypt: {
      keyId: UUID("..."),
      algorithm: "AEAD_AES_256_CBC_HMAC_SHA_512-Deterministic",
      value: "sensitive health notes"
    }
  }
}
```

### 3. 数据备份策略

#### 自动备份配置
```bash
# MongoDB Atlas 自动备份
# 本地备份脚本
mongodump --uri="mongodb://localhost:27017/health_management" \
          --out="/backup/$(date +%Y%m%d)" \
          --gzip

# 备份保留策略
find /backup -type d -mtime +30 -exec rm -rf {} +
```

## 📊 性能监控

### 1. 关键指标监控

#### 数据库性能指标
- 连接数
- 查询响应时间
- 索引命中率
- 磁盘 I/O
- 内存使用率

#### 业务指标
- 用户活跃度
- 数据记录频率
- 查询模式分析
- 存储增长趋势

### 2. 查询优化

#### 查询性能分析
```javascript
// 分析查询执行计划
db.weights.find({ 
  userId: ObjectId("..."), 
  date: { $gte: ISODate("2024-01-01") } 
}).explain("executionStats");

// 识别缺失的索引
db.weights.find({ userId: ObjectId("...") }).hint({ $natural: 1 }).explain();
```

## 🔄 数据迁移策略

### 1. Schema 变更管理

#### 迁移脚本示例
```javascript
// 添加新字段迁移
db.users.updateMany(
  { "settings.theme": { $exists: false } },
  { $set: { "settings.theme": "light" } }
);

// 数据结构调整
db.measurements.find().forEach(function(doc) {
  if (doc.chest && typeof doc.chest === 'number') {
    db.measurements.updateOne(
      { _id: doc._id },
      { 
        $set: { 
          "measurements.chest": doc.chest 
        },
        $unset: { chest: 1 }
      }
    );
  }
});
```

### 2. 版本兼容性

#### 向后兼容设计
- 新字段设为可选
- 保留旧字段一段时间
- 渐进式数据迁移
- 版本标识字段

---

**📋 相关文档**
- [后端架构](../backend/README.md)
- [API 设计](../api/README.md)
- [数据索引策略](./indexes.md)