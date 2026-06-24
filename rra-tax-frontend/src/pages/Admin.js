import React from 'react';
import MainLayout from '../components/Layout/MainLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AdminWorkspace from '../components/Admin/AdminWorkspace';

const Admin = () => {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();

  const isAdmin = user?.role === 'ADMINISTRATOR';

  if (authLoading) {
    return (
      <MainLayout>
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Checking admin access...</div>
      </MainLayout>
    );
  }

  if (!isAdmin) {
    return (
      <MainLayout>
        <div className="page-header">
          <h1>{t('admin.title')}</h1>
          <p>{t('admin.subtitle')}</p>
        </div>
        <div className="breakdown-grid">You do not have permission to manage tax records.</div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('admin.title')}</h1>
        <p>{t('admin.subtitle')}</p>
      </div>

      <AdminWorkspace
        canManage={false}
        canPublish={false}
        workspaceTitle={t('admin.title')}
        workspaceSubtitle={t('admin.viewOnlySubtitle')}
      />
    </MainLayout>
  );
};

export default Admin;
