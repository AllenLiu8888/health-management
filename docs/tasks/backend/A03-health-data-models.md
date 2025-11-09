# A03: 健康数据模型设计

## 📋 任务概述

**任务名称**: 健康数据模型设计
**任务代码**: A03
**预估时间**: 2-3小时
**优先级**: 高
**依赖任务**: A01 (用户数据模型), A02 (认证路由和控制器)

## 🎯 任务目标

设计和实现健康管理系统的核心数据模型，包括体重、围度、训练和作息记录，建立完整的数据关系和验证规则。

## 📝 详细需求

### 核心数据模型

#### 1. Weight Model (体重记录)
**业务规则**: 每用户每日只能有一条记录，新记录覆盖当日旧记录
```typescript
interface IWeight {
  userId: ObjectId;           // 用户ID
  weight: number;             // 体重 (kg)
  date: Date;                 // 记录日期
  bmi?: number;              // BMI (自动计算)
  bodyFatPercentage?: number; // 体脂率 (%)
  muscleMass?: number;        // 肌肉量 (kg)
  notes?: string;             // 备注
  createdAt: Date;
  updatedAt: Date;
}
```

#### 2. Measurement Model (围度记录)
**业务规则**: 每用户每日只能有一条记录，新记录覆盖当日旧记录
```typescript
interface IMeasurement {
  userId: ObjectId;      // 用户ID
  date: Date;            // 记录日期
  measurements: {
    chest?: number;      // 胸围 (cm)
    waist?: number;      // 腰围 (cm)
    hip?: number;        // 臀围 (cm)
    thigh?: number;      // 大腿围 (cm)
    arm?: number;        // 臂围 (cm)
    neck?: number;       // 颈围 (cm)
  };
  notes?: string;        // 备注
  createdAt: Date;
  updatedAt: Date;
}
```

#### 3. Training Model (训练记录)
**业务规则**: 每用户每日可有多条记录，支持多次训练
```typescript
interface ITraining {
  userId: ObjectId;         // 用户ID
  date: Date;               // 训练日期
  type: 'cardio' | 'strength' | 'flexibility' | 'sports' | 'other'; // 训练类型
  name: string;             // 训练名称
  duration: number;         // 持续时间 (分钟)
  calories?: number;        // 消耗卡路里
  intensity: 'low' | 'medium' | 'high'; // 强度等级
  exercises?: Array<{       // 具体运动项目
    name: string;           // 运动名称
    sets?: number;          // 组数
    reps?: number;          // 次数
    weight?: number;        // 重量 (kg)
    distance?: number;      // 距离 (km)
    time?: number;          // 时间 (秒)
  }>;
  notes?: string;           // 备注
  createdAt: Date;
  updatedAt: Date;
}
```

#### 4. Sleep Model (作息记录)
**业务规则**: 每用户每日只能有一条记录，新记录覆盖当日旧记录
```typescript
interface ISleep {
  userId: ObjectId;        // 用户ID
  date: Date;              // 记录日期 (睡觉日期)
  bedTime: Date;           // 上床时间
  sleepTime?: Date;        // 入睡时间
  wakeTime: Date;          // 起床时间
  duration: number;        // 睡眠时长 (分钟)
  quality: 'poor' | 'fair' | 'good' | 'excellent'; // 睡眠质量
  mood: 'bad' | 'neutral' | 'good' | 'great'; // 起床心情
  notes?: string;          // 备注
  createdAt: Date;
  updatedAt: Date;
}
```

## 🔧 实现步骤

### 步骤1: 创建Weight模型
- [ ] 定义Weight Schema
- [ ] 实现数据验证规则
- [ ] 添加复合索引 (userId + date)
- [ ] 实现BMI自动计算
- [ ] 创建静态方法和实例方法

### 步骤2: 创建Measurement模型
- [ ] 定义Measurement Schema
- [ ] 实现围度数据验证
- [ ] 添加复合索引 (userId + date)
- [ ] 实现数据单位转换方法

### 步骤3: 创建Training模型
- [ ] 定义Training Schema
- [ ] 实现运动类型枚举验证
- [ ] 添加索引 (userId + date)
- [ ] 实现训练数据聚合方法

### 步骤4: 创建Sleep模型
- [ ] 定义Sleep Schema
- [ ] 实现时间逻辑验证
- [ ] 添加复合索引 (userId + date)
- [ ] 实现睡眠质量分析方法

### 步骤5: 数据关系和验证
- [ ] 建立与User模型的关联
- [ ] 实现跨模型数据验证
- [ ] 添加数据完整性检查
- [ ] 创建数据迁移脚本

### 步骤6: 编写测试
- [ ] 单元测试覆盖所有模型
- [ ] 验证业务规则测试
- [ ] 数据完整性测试
- [ ] 性能测试

## 📁 文件结构

```
server/src/
├── models/
│   ├── Weight.model.ts      # 体重模型
│   ├── Measurement.model.ts # 围度模型
│   ├── Training.model.ts    # 训练模型
│   └── Sleep.model.ts       # 作息模型
├── types/
│   └── health.types.ts      # 健康数据类型定义
├── validators/
│   └── health.validator.ts  # 健康数据验证
└── tests/
    └── models/
        ├── weight.test.ts
        ├── measurement.test.ts
        ├── training.test.ts
        └── sleep.test.ts
```

## 🔍 验证规则

### Weight模型验证
- weight: 30-300 kg
- bodyFatPercentage: 5-50%
- muscleMass: 10-100 kg
- 每用户每日唯一记录

### Measurement模型验证
- 所有围度: 10-200 cm
- 至少需要一个围度数据
- 每用户每日唯一记录

### Training模型验证
- duration: 1-480 分钟
- calories: 1-2000 卡路里
- exercises数组最多20项
- 每日可多条记录

### Sleep模型验证
- bedTime < wakeTime (考虑跨日情况)
- duration: 60-960 分钟 (1-16小时)
- 每用户每日唯一记录

## 🎯 验收标准

### 功能要求
- [ ] 所有模型正确创建并可保存数据
- [ ] 业务规则正确实施（每日记录限制）
- [ ] 数据验证规则正常工作
- [ ] 自动计算字段正确（BMI、睡眠时长等）

### 性能要求
- [ ] 数据库索引优化查询性能
- [ ] 模型方法执行时间<100ms
- [ ] 支持批量操作

### 质量要求
- [ ] 测试覆盖率>90%
- [ ] TypeScript类型安全
- [ ] 代码通过ESLint检查
- [ ] 文档完整清晰

## 🚀 下一步任务

完成A03后，继续执行：
- **A04**: 健康数据控制器实现
- **A05**: 健康数据路由和验证

## 📚 参考资料

- [Mongoose Schema Guide](https://mongoosejs.com/docs/guide.html)
- [MongoDB Index Best Practices](https://docs.mongodb.com/manual/applications/indexes/)
- [Health Data Standards](https://www.hl7.org/fhir/)

---

**创建时间**: 2025-09-17
**负责人**: AI Assistant
**状态**: 待开始