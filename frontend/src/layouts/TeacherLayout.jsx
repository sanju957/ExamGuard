import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';

export const TeacherLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="app-layout" style={{ background: '#F4F9FF', minHeight: '100vh', overflowX: 'hidden' }}>
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="main-wrapper" style={{ background: '#F4F9FF', overflowX: 'hidden' }}>
        <Navbar
          showTeacherLinks={true}
          onMenuToggle={() => setMobileMenuOpen((prev) => !prev)}
        />
        <main
          className="main-content"
          style={{
            width: '100%',
            maxWidth: '1152px',
            margin: '0 auto',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default TeacherLayout;
