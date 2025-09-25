'use client';

import React from 'react';
import Header from './Header';

interface LayoutProps {
  children: React.ReactNode;
  showHeader?: boolean;
  title?: string;
  className?: string;
}

/**
 * Component Layout chính của ứng dụng với Header mới
 */
const Layout: React.FC<LayoutProps> = ({
  children,
  showHeader = true,
  title,
  className = '',
}) => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      {showHeader && <Header />}

      {/* Main content */}
      <main className={`${showHeader ? 'pt-0' : ''} ${className}`}>
        {/* Page title - chỉ hiển thị nếu không có header hoặc cần title riêng */}
        {title && !showHeader && (
          <div className="bg-white shadow-sm border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="py-6">
                <h1 className="text-2xl font-bold text-gray-900">
                  {title}
                </h1>
              </div>
            </div>
          </div>
        )}

        {/* Page content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
