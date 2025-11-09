import React from 'react';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import type { User } from '@/types/common.types';

interface LayoutProps {
  children: React.ReactNode;
  user?: User | null;
  onLogout?: () => void;
  showFooter?: boolean;
  className?: string;
}

const Layout: React.FC<LayoutProps> = ({
  children,
  user,
  onLogout,
  showFooter = true,
  className = '',
}) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header user={user} onLogout={onLogout} />

      <main className={`flex-1 ${className}`}>
        {children}
      </main>

      {showFooter && <Footer />}
    </div>
  );
};

export default Layout;