# 健康数据接口文档

## 📊 接口概览

健康数据模块包含用户的核心健康追踪数据：体重、身体围度、训练记录和作息数据。

**Base Path**: `/api/v1/health`

## 🏋️ 体重管理接口

### 获取体重记录列表

**GET** `/health/weight`

获取用户的体重记录列表，支持日期范围筛选和分页。

#### 请求参数

**Query Parameters:**
```
startDate    string   开始日期 (YYYY-MM-DD)
endDate      string   结束日期 (YYYY-MM-DD)
page         integer  页码，默认 1
limit        integer  每页数量，默认 20，最大 100
sort         string   排序字段，默认 "-date"
```

#### 响应示例
```json
{
  "success": true,
  "data": [
    {
      "id": "65a1b2c3d4e5f6789012345",
      "weight": 75.5,
      "date": "2024-01-15",
      "unit": "kg",
      "notes": "晨起空腹",
      "createdAt": "2024-01-15T02:30:00.000Z",
      "updatedAt": "2024-01-15T02:30:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "totalPages": 3
    }
  }
}
```

### 创建/更新体重记录

**POST** `/health/weight`

创建新的体重记录。如果当天已有记录，则更新现有记录。

#### 请求体
```json
{
  "weight": 75.5,
  "date": "2024-01-15",
  "unit": "kg",
  "notes": "晨起空腹"
}
```

#### 字段说明
- `weight` (required): 体重值，范围 30-300
- `date` (required): 记录日期，格式 YYYY-MM-DD
- `unit` (optional): 单位，默认 "kg"，可选 "lb"
- `notes` (optional): 备注，最大长度 500 字符

#### 响应示例
```json
{
  "success": true,
  "data": {
    "id": "65a1b2c3d4e5f6789012345",
    "weight": 75.5,
    "date": "2024-01-15",
    "unit": "kg",
    "notes": "晨起空腹",
    "isUpdated": false,
    "createdAt": "2024-01-15T02:30:00.000Z",
    "updatedAt": "2024-01-15T02:30:00.000Z"
  }
}
```

### 获取单个体重记录

**GET** `/health/weight/:id`

获取指定 ID 的体重记录详情。

#### 响应示例
```json
{
  "success": true,
  "data": {
    "id": "65a1b2c3d4e5f6789012345",
    "weight": 75.5,
    "date": "2024-01-15",
    "unit": "kg",
    "notes": "晨起空腹",
    "createdAt": "2024-01-15T02:30:00.000Z",
    "updatedAt": "2024-01-15T02:30:00.000Z"
  }
}
```

### 删除体重记录

**DELETE** `/health/weight/:id`

删除指定的体重记录。

#### 响应示例
```json
{
  "success": true,
  "data": {
    "message": "体重记录删除成功"
  }
}
```

## 📏 身体围度接口

### 获取围度记录列表

**GET** `/health/measurements`

获取用户的身体围度记录列表。

#### 请求参数
与体重接口相同的分页和筛选参数。

#### 响应示例
```json
{
  "success": true,
  "data": [
    {
      "id": "65a1b2c3d4e5f6789012346",
      "date": "2024-01-15",
      "measurements": {
        "chest": 95.5,
        "waist": 78.0,
        "hip": 88.5,
        "thigh": 55.0,
        "arm": 32.5,
        "forearm": 28.0,
        "calf": 35.0
      },
      "unit": "cm",
      "notes": "训练日测量",
      "createdAt": "2024-01-15T03:15:00.000Z",
      "updatedAt": "2024-01-15T03:15:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 30,
      "totalPages": 2
    }
  }
}
```

### 创建/更新围度记录

**POST** `/health/measurements`

创建新的围度记录。支持部分字段更新。

#### 请求体
```json
{
  "date": "2024-01-15",
  "measurements": {
    "chest": 95.5,
    "waist": 78.0,
    "hip": 88.5,
    "thigh": 55.0,
    "arm": 32.5,
    "forearm": 28.0,
    "calf": 35.0
  },
  "unit": "cm",
  "notes": "训练日测量"
}
```

#### 字段说明
- `date` (required): 记录日期
- `measurements` (required): 围度数据对象
  - `chest`: 胸围
  - `waist`: 腰围
  - `hip`: 臀围
  - `thigh`: 大腿围
  - `arm`: 上臂围
  - `forearm`: 前臂围
  - `calf`: 小腿围
- `unit` (optional): 单位，默认 "cm"
- `notes` (optional): 备注

## 🏋️‍♂️ 训练记录接口

### 获取训练记录列表

**GET** `/health/training`

获取用户的训练记录列表。训练记录支持每日多条。

#### 请求参数
```
startDate    string   开始日期
endDate      string   结束日期
exercise     string   训练动作筛选
category     string   训练类型筛选 (strength/cardio/flexibility)
page         integer  页码
limit        integer  每页数量
sort         string   排序字段，默认 "-createdAt"
```

#### 响应示例
```json
{
  "success": true,
  "data": [
    {
      "id": "65a1b2c3d4e5f6789012347",
      "date": "2024-01-15",
      "exercise": "深蹲",
      "category": "strength",
      "sets": [
        {
          "setNumber": 1,
          "reps": 12,
          "weight": 60,
          "unit": "kg",
          "restTime": 90
        },
        {
          "setNumber": 2,
          "reps": 10,
          "weight": 65,
          "unit": "kg",
          "restTime": 90
        }
      ],
      "duration": 1800,
      "notes": "感觉状态不错",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 156,
      "totalPages": 8
    }
  }
}
```

### 创建训练记录

**POST** `/health/training`

创建新的训练记录。

#### 请求体
```json
{
  "date": "2024-01-15",
  "exercise": "深蹲",
  "category": "strength",
  "sets": [
    {
      "setNumber": 1,
      "reps": 12,
      "weight": 60,
      "unit": "kg",
      "restTime": 90
    }
  ],
  "duration": 1800,
  "notes": "感觉状态不错"
}
```

#### 字段说明
- `date` (required): 训练日期
- `exercise` (required): 训练动作名称
- `category` (required): 训练类型，枚举值：
  - `strength`: 力量训练
  - `cardio`: 有氧训练
  - `flexibility`: 柔韧性训练
- `sets` (required): 训练组数数组
  - `setNumber`: 组数编号
  - `reps`: 次数
  - `weight`: 重量
  - `unit`: 重量单位
  - `restTime`: 休息时间（秒）
- `duration` (optional): 总训练时长（秒）
- `notes` (optional): 备注

### 更新训练记录

**PUT** `/health/training/:id`

更新指定的训练记录。

### 删除训练记录

**DELETE** `/health/training/:id`

删除指定的训练记录。

## 😴 作息记录接口

### 获取作息记录列表

**GET** `/health/sleep`

获取用户的作息记录列表。

#### 响应示例
```json
{
  "success": true,
  "data": [
    {
      "id": "65a1b2c3d4e5f6789012348",
      "date": "2024-01-15",
      "bedTime": "23:30",
      "wakeTime": "07:00",
      "duration": 450,
      "quality": 8,
      "energyLevel": 7,
      "notes": "睡眠质量不错",
      "createdAt": "2024-01-15T23:30:00.000Z",
      "updatedAt": "2024-01-16T07:00:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 60,
      "totalPages": 3
    }
  }
}
```

### 创建/更新作息记录

**POST** `/health/sleep`

创建或更新作息记录。每日只能有一条记录。

#### 请求体
```json
{
  "date": "2024-01-15",
  "bedTime": "23:30",
  "wakeTime": "07:00",
  "quality": 8,
  "energyLevel": 7,
  "notes": "睡眠质量不错"
}
```

#### 字段说明
- `date` (required): 记录日期
- `bedTime` (required): 睡觉时间，格式 HH:MM
- `wakeTime` (required): 起床时间，格式 HH:MM
- `quality` (required): 睡眠质量评分，1-10
- `energyLevel` (required): 精力水平评分，1-10
- `notes` (optional): 备注
- `duration`: 睡眠时长（分钟），自动计算

## 📈 统计数据接口

### 获取健康数据统计

**GET** `/health/stats`

获取用户的健康数据统计信息。

#### 请求参数
```
period    string   统计周期 (week/month/quarter/year)
type      string   数据类型 (weight/measurements/training/sleep)
```

#### 响应示例
```json
{
  "success": true,
  "data": {
    "weight": {
      "current": 75.5,
      "change": -2.3,
      "changePercent": -2.9,
      "trend": "decreasing",
      "records": 28
    },
    "training": {
      "totalSessions": 12,
      "totalDuration": 21600,
      "averageSession": 1800,
      "categories": {
        "strength": 8,
        "cardio": 3,
        "flexibility": 1
      }
    },
    "sleep": {
      "averageDuration": 452,
      "averageQuality": 7.8,
      "averageEnergyLevel": 7.2,
      "records": 25
    }
  }
}
```

## ⚠️ 错误处理

### 常见错误代码

- `VALIDATION_ERROR`: 数据验证失败
- `DUPLICATE_ENTRY`: 重复记录（体重/围度/作息每日限一条）
- `INVALID_DATE_FORMAT`: 日期格式错误
- `VALUE_OUT_OF_RANGE`: 数值超出有效范围
- `EXERCISE_NOT_FOUND`: 训练动作不存在

### 错误示例
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "数据验证失败",
    "details": [
      {
        "field": "weight",
        "message": "体重必须在30-300kg之间",
        "value": 500
      }
    ]
  }
}
```

## 🔄 业务规则

### 数据约束
1. **体重记录**: 每用户每日最多一条，新记录覆盖旧记录
2. **围度记录**: 每用户每日最多一条，支持部分字段更新
3. **作息记录**: 每用户每日最多一条，新记录覆盖旧记录
4. **训练记录**: 每用户每日可多条，支持追加

### 数据验证
- 所有日期必须为有效的日期格式
- 数值字段必须在合理范围内
- 必填字段不能为空
- 字符串字段有长度限制

### 权限控制
- 用户只能访问自己的健康数据
- 分享链接可以访问指定用户的部分数据（只读）