import React from 'react';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-50 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo and description */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">H</span>
              </div>
              <span className="text-xl font-semibold text-gray-900">健康管理</span>
            </div>
            <p className="text-gray-600 text-sm mb-4">
              专业的个人健康数据管理平台，帮助您记录和追踪体重、围度、训练和作息等健康指标，
              让健康管理变得简单高效。
            </p>
            <p className="text-gray-500 text-xs">
              数据安全可靠，隐私保护严格，支持数据导出和分享功能。
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">快速链接</h3>
            <ul className="space-y-2">
              <li>
                <a href="/dashboard" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  仪表板
                </a>
              </li>
              <li>
                <a href="/weight" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  体重记录
                </a>
              </li>
              <li>
                <a href="/measurements" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  围度记录
                </a>
              </li>
              <li>
                <a href="/training" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  训练记录
                </a>
              </li>
              <li>
                <a href="/sleep" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  作息记录
                </a>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">支持</h3>
            <ul className="space-y-2">
              <li>
                <a href="/help" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  使用帮助
                </a>
              </li>
              <li>
                <a href="/privacy" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  隐私政策
                </a>
              </li>
              <li>
                <a href="/terms" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  服务条款
                </a>
              </li>
              <li>
                <a href="/contact" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  联系我们
                </a>
              </li>
              <li>
                <a href="/feedback" className="text-gray-600 hover:text-gray-900 text-sm transition-colors">
                  意见反馈
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 pt-8 border-t border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-500 text-sm">
              © {currentYear} 健康管理平台. 保留所有权利.
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <a href="https://github.com" className="text-gray-400 hover:text-gray-600 transition-colors">
                <span className="sr-only">GitHub</span>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 0C4.477 0 0 4.484 0 10.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0110 4.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.942.359.31.678.921.678 1.856 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0020 10.017C20 4.484 15.522 0 10 0z" clipRule="evenodd" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;