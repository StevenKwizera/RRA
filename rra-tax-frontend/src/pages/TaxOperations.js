import React from 'react';
import MainLayout from '../components/Layout/MainLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AdminWorkspace from '../components/Admin/AdminWorkspace';

const TaxOperations = () => {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();

  const isManager = user?.role === 'MANAGER';
  const isAnalyst = user?.role === 'ANALYST';
  const allowed = isManager || isAnalyst;

  if (authLoading) {
    return (
      <MainLayout>
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>{t('common.loading')}</div>
      </MainLayout>
    );
  }

  if (!allowed) {
    return (
      <MainLayout>
        <div className="page-header">
          <h1>{t('taxOperations.title')}</h1>
          <p>{t('taxOperations.subtitle')}</p>
        </div>
        <div className="breakdown-grid">{t('taxOperations.noAccess')}</div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('taxOperations.title')}</h1>
        <p>{t('taxOperations.subtitle')}</p>
      </div>

      <AdminWorkspace
        defaultTab={isManager ? 'publications' : 'publications'}
        canManage={isManager}
        canPublish={isManager || isAnalyst}
        workspaceTitle={isAnalyst ? t('taxOperations.publishTitle') : t('taxOperations.workspaceTitle')}
        workspaceSubtitle={isAnalyst ? t('taxOperations.publishSubtitle') : t('taxOperations.workspaceSubtitle')}
      />
    </MainLayout>
  );
};

export default TaxOperations;
