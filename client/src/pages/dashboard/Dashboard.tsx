import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout, Card, Button, LoadingSpinner } from '@/components';
import { useAuth } from '@/contexts/AuthContext';
import {
  useLatestWeight,
  useLatestMeasurement,
  useLatestSleep,
  useWeightRecords,
  useMeasurementRecords,
  useTrainingRecords,
  useSleepRecords,
} from '@/hooks/useHealth';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Fetch latest data
  const { data: latestWeight, isLoading: weightLoading, error: weightError } = useLatestWeight();
  const { data: latestMeasurement, isLoading: measurementLoading, error: measurementError } = useLatestMeasurement();
  const { data: latestSleep, isLoading: sleepLoading, error: sleepError } = useLatestSleep();

  // Fetch recent records for activity feed
  const { data: recentWeights, error: recentWeightsError } = useWeightRecords({ limit: 3, sort: 'desc' });
  const { data: recentMeasurements, error: recentMeasurementsError } = useMeasurementRecords({ limit: 3, sort: 'desc' });
  const { data: recentTraining, error: recentTrainingError } = useTrainingRecords({ limit: 3, sort: 'desc' });
  const { data: recentSleep, error: recentSleepError } = useSleepRecords({ limit: 3, sort: 'desc' });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get recent activities
  const getRecentActivities = () => {
    const activities: Array<{
      id: string;
      type: 'weight' | 'measurement' | 'training' | 'sleep';
      title: string;
      date: string;
      icon: React.ReactNode;
      color: string;
    }> = [];

    // Add weight records
    recentWeights?.data?.forEach((record) => {
      activities.push({
        id: record.id,
        type: 'weight',
        title: `体重: ${record.weight} kg`,
        date: record.date,
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        ),
        color: 'text-blue-600 bg-blue-100',
      });
    });

    // Add measurement records
    recentMeasurements?.data?.forEach((record) => {
      const validMeasurements = Object.entries(record.measurements).filter(
        ([_, value]) => value !== undefined && value !== null
      );
      if (validMeasurements.length > 0) {
        activities.push({
          id: record.id,
          type: 'measurement',
          title: `围度记录 (${validMeasurements.length}项)`,
          date: record.date,
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m-9 3v12a1 1 0 001 1h8a1 1 0 001-1V7M9 7h6" />
            </svg>
          ),
          color: 'text-orange-600 bg-orange-100',
        });
      }
    });

    // Add training records
    recentTraining?.data?.forEach((record) => {
      activities.push({
        id: record.id,
        type: 'training',
        title: `${record.name} (${record.duration}分钟)`,
        date: record.date,
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        ),
        color: 'text-green-600 bg-green-100',
      });
    });

    // Add sleep records
    recentSleep?.data?.forEach((record) => {
      const duration = record.duration
        ? `${Math.floor(record.duration / 60)}小时${record.duration % 60}分钟`
        : '未知';
      activities.push({
        id: record.id,
        type: 'sleep',
        title: `睡眠: ${duration}`,
        date: record.date,
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        ),
        color: 'text-purple-600 bg-purple-100',
      });
    });

    // Sort by date and return latest 5
    return activities
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  };

  const recentActivities = getRecentActivities();
  const displayName = user?.profile?.nickname || user?.email?.split('@')[0] || '用户';

  return (
    <Layout user={user} onLogout={logout}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            欢迎回来，{displayName}！
          </h1>
          <p className="mt-2 text-gray-600">
            查看您的健康数据和趋势
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Weight Card */}
          <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/weight')}>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">体重记录</h3>
            {weightLoading ? (
              <LoadingSpinner size="sm" />
            ) : latestWeight ? (
              <>
                <p className="text-3xl font-bold text-blue-600 mb-1">{latestWeight.weight} kg</p>
                {latestWeight.bmi && (
                  <p className="text-sm text-gray-500">BMI: {latestWeight.bmi}</p>
                )}
              </>
            ) : (
              <>
                <p className="text-3xl font-bold text-gray-400 mb-2">--</p>
                <p className="text-sm text-gray-500">暂无数据</p>
              </>
            )}
          </Card>

          {/* Training Card */}
          <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/training')}>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">训练记录</h3>
            {recentTraining?.data?.length ? (
              <>
                <p className="text-3xl font-bold text-green-600 mb-1">{recentTraining.data.length}</p>
                <p className="text-sm text-gray-500">最近记录</p>
              </>
            ) : (
              <>
                <p className="text-3xl font-bold text-gray-400 mb-2">--</p>
                <p className="text-sm text-gray-500">暂无数据</p>
              </>
            )}
          </Card>

          {/* Sleep Card */}
          <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/sleep')}>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">作息记录</h3>
            {sleepLoading ? (
              <LoadingSpinner size="sm" />
            ) : latestSleep ? (
              <>
                <p className="text-3xl font-bold text-purple-600 mb-1">
                  {latestSleep.duration ? `${Math.floor(latestSleep.duration / 60)}h` : '--'}
                </p>
                <p className="text-sm text-gray-500">最近睡眠</p>
              </>
            ) : (
              <>
                <p className="text-3xl font-bold text-gray-400 mb-2">--</p>
                <p className="text-sm text-gray-500">暂无数据</p>
              </>
            )}
          </Card>

          {/* Measurement Card */}
          <Card className="text-center cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/measurements')}>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m-9 3v12a1 1 0 001 1h8a1 1 0 001-1V7M9 7h6" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">围度记录</h3>
            {measurementLoading ? (
              <LoadingSpinner size="sm" />
            ) : latestMeasurement ? (
              <>
                <p className="text-3xl font-bold text-orange-600 mb-1">
                  {Object.values(latestMeasurement.measurements).filter(v => v !== undefined && v !== null).length}
                </p>
                <p className="text-sm text-gray-500">测量项</p>
              </>
            ) : (
              <>
                <p className="text-3xl font-bold text-gray-400 mb-2">--</p>
                <p className="text-sm text-gray-500">暂无数据</p>
              </>
            )}
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">快速记录</h3>
            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/weight')}
              >
                记录体重
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/training')}
              >
                记录训练
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/sleep')}
              >
                记录作息
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => navigate('/measurements')}
              >
                记录围度
              </Button>
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">最近动态</h3>
            <div className="space-y-4">
              {recentActivities.length > 0 ? (
                recentActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/${activity.type === 'measurement' ? 'measurements' : activity.type}`)}
                  >
                    <div className={`p-2 rounded-lg ${activity.color}`}>
                      {activity.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {activity.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(activity.date)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p>暂无记录</p>
                  <p className="text-sm mt-1">开始记录您的健康数据吧！</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* User Profile Summary */}
        {user?.profile && (
          <div className="mt-8">
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">个人信息</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {user.profile.height && (
                  <div>
                    <p className="text-sm text-gray-500">身高</p>
                    <p className="text-lg font-medium">{user.profile.height} cm</p>
                  </div>
                )}
                {user.profile.targetWeight && (
                  <div>
                    <p className="text-sm text-gray-500">目标体重</p>
                    <p className="text-lg font-medium">{user.profile.targetWeight} kg</p>
                  </div>
                )}
                {user.profile.gender && (
                  <div>
                    <p className="text-sm text-gray-500">性别</p>
                    <p className="text-lg font-medium">
                      {user.profile.gender === 'male' ? '男' :
                       user.profile.gender === 'female' ? '女' : '其他'}
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
