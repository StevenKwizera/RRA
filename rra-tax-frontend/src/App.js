import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import OtpVerification from './pages/OtpVerification';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import TotalTaxes from './pages/TotalTaxes';
import LateDeclaration from './pages/LateDeclaration';
import Declaration from './pages/Declaration';
import ComplianceRate from './pages/ComplianceRate';
import InAudit from './pages/InAudit';
import InImmiscible from './pages/InImmiscible';
import PaymentDelay from './pages/PaymentDelay';
import UserManagement from './pages/UserManagement';
import DataIntegration from './pages/DataIntegration';
import Reporting from './pages/Reporting';
import Analytics from './pages/Analytics';
import Admin from './pages/Admin';
import TaxOperations from './pages/TaxOperations';
import KPIManagement from './pages/KPIManagement';
import Collaboration from './pages/Collaboration';
import Governance from './pages/Governance';
import UserProfile from './pages/UserProfile';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import './index.css';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" />;
}

function AdminOnlyRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  return user?.role === 'ADMINISTRATOR' ? children : <Navigate to="/dashboard" />;
}

function TaxOperationsRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  const allowed = ['MANAGER', 'ANALYST'].includes(user?.role);
  return allowed ? children : <Navigate to="/dashboard" />;
}

function AnalystOnlyRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  return user?.role === 'ANALYST' ? children : <Navigate to="/dashboard" />;
}

function ManagerOnlyRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  return user?.role === 'MANAGER' ? children : <Navigate to="/dashboard" />;
}

function ReportsRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  const allowed = ['ADMINISTRATOR', 'MANAGER', 'ANALYST'].includes(user?.role);
  return allowed ? children : <Navigate to="/dashboard" />;
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <Router>
          <div className="App">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/verify-otp" element={<OtpVerification />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Dashboard Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              {/* Revenue Authority Sidebar Routes */}
              <Route
                path="/total-taxes"
                element={
                  <ProtectedRoute>
                    <TotalTaxes />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/late-declaration"
                element={
                  <ProtectedRoute>
                    <LateDeclaration />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/declaration"
                element={
                  <ProtectedRoute>
                    <Declaration />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compliance-rate"
                element={
                  <ProtectedRoute>
                    <ComplianceRate />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/in-audit"
                element={
                  <ProtectedRoute>
                    <InAudit />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/in-immiscible"
                element={
                  <ProtectedRoute>
                    <InImmiscible />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment-delay"
                element={
                  <ProtectedRoute>
                    <PaymentDelay />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/user-management"
                element={
                  <ProtectedRoute>
                    <UserManagement />
                  </ProtectedRoute>
                }
              />

              {/* New Modules */}
              <Route
                path="/data-integration"
                element={
                  <ProtectedRoute>
                    <DataIntegration />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reporting"
                element={
                  <ReportsRoute>
                    <Reporting />
                  </ReportsRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <AnalystOnlyRoute>
                    <Analytics />
                  </AnalystOnlyRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminOnlyRoute>
                    <Admin />
                  </AdminOnlyRoute>
                }
              />
              <Route
                path="/tax-operations"
                element={
                  <TaxOperationsRoute>
                    <TaxOperations />
                  </TaxOperationsRoute>
                }
              />
              <Route
                path="/kpi-management"
                element={
                  <ManagerOnlyRoute>
                    <KPIManagement />
                  </ManagerOnlyRoute>
                }
              />
              <Route
                path="/collaboration"
                element={
                  <ProtectedRoute>
                    <Collaboration />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/messages"
                element={
                  <ProtectedRoute>
                    <Collaboration />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/governance"
                element={
                  <ProtectedRoute>
                    <Governance />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <UserProfile />
                  </ProtectedRoute>
                }
              />

              {/* Default route */}
              <Route path="/" element={<Navigate to="/dashboard" />} />

              {/* Catch all route - redirect to dashboard */}
              <Route path="*" element={<Navigate to="/dashboard" />} />
            </Routes>
          </div>
        </Router>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
