import React, { useState, useEffect } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import { usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const emptyUser = {
  name: '',
  email: '',
  role: 'ANALYST',
  department: '',
  phone: '',
  password: '',
};

const UserManagement = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resettingUserId, setResettingUserId] = useState(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState(emptyUser);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersAPI.getAdminUsers();
      if (response.success) {
        setUsers(response.data || []);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await usersAPI.createUser(newUser);
      if (response.success) {
        alert(`User created: ${newUser.email}`);
        setShowAddUserModal(false);
        setNewUser(emptyUser);
        await fetchUsers();
      } else {
        alert(response.message || 'Failed to create user');
      }
    } catch (error) {
      alert(error.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = (id, role) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
  };

  const handleSaveUser = async (targetUser) => {
    const adminMessage = window.prompt('Optional message to user about this update:', '') || '';
    try {
      const response = await usersAPI.updateAdminUser(targetUser.id, {
        email: targetUser.email,
        name: targetUser.name,
        role: targetUser.role,
        department: targetUser.department,
        phone: targetUser.phone,
        active: targetUser.active,
        adminMessage,
      });
      if (!response.success) {
        alert(response.message || 'Failed to update user');
        return;
      }
      alert('User updated successfully');
      await fetchUsers();
    } catch (error) {
      alert(error.message || 'Failed to update user');
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      const targetUser = users.find((u) => u.id === id);
      const action = targetUser?.active ? 'suspend' : 'activate';
      const adminMessage = window.prompt(`Optional message to user about this ${action}:`, '') || '';

      const response = await usersAPI.toggleUserStatus(id, adminMessage);
      if (!response.success) {
        alert(response.message || 'Failed to change status');
        return;
      }
      await fetchUsers();
    } catch (error) {
      alert(error.message || 'Failed to change status');
    }
  };

  const handleResetPassword = async (targetUser) => {
    const confirmMessage = t('userManagement.resetPasswordConfirm').replace('{{email}}', targetUser.email);
    if (!window.confirm(confirmMessage)) return;

    setResettingUserId(targetUser.id);
    try {
      const response = await usersAPI.resetAdminUserPassword(targetUser.id);
      if (!response.success) {
        alert(response.message || t('userManagement.resetPasswordFailed'));
        return;
      }
      alert(response.message || t('userManagement.resetPasswordSuccess'));
    } catch (error) {
      alert(error.message || t('userManagement.resetPasswordFailed'));
    } finally {
      setResettingUserId(null);
    }
  };

  const handleDeleteUser = async (id) => {
    const targetUser = users.find((u) => u.id === id);
    const confirmed = window.confirm(`Delete user ${targetUser?.email || id}? This cannot be undone.`);
    if (!confirmed) return;

    try {
      const response = await usersAPI.deleteAdminUser(id);
      if (!response.success) {
        alert(response.message || 'Failed to delete user');
        return;
      }
      await fetchUsers();
    } catch (error) {
      alert(error.message || 'Failed to delete user');
    }
  };

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('userManagement.title')}</h1>
        <p>{t('userManagement.subtitle')}</p>
      </div>

      <div className="users-table-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>{t('userManagement.manageProfiles')}</h3>
          {user?.role === 'ADMINISTRATOR' && (
            <button className="export-btn print" onClick={() => setShowAddUserModal(true)}>
              {t('userManagement.addUser')}
            </button>
          )}
        </div>

        <table className="users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>Loading users...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>No users found</td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: '600' }}>
                    {u.name}
                    <br />
                    <span style={{ fontSize: '12px', fontWeight: 'normal', color: '#64748b' }}>{u.email}</span>
                  </td>
                  <td>
                    <select
                      style={{ padding: '5px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="ADMINISTRATOR">ADMINISTRATOR</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="ANALYST">ANALYST</option>
                    </select>
                  </td>
                  <td>{u.department || '-'}</td>
                  <td>
                    <span className={`status-badge ${u.active ? 'active' : 'inactive'}`}>
                      {u.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="user-actions-cell">
                    <button className="action-btn edit" onClick={() => handleSaveUser(u)}>Save</button>
                    <button
                      className="action-btn history"
                      onClick={() => handleResetPassword(u)}
                      disabled={resettingUserId === u.id}
                    >
                      {resettingUserId === u.id ? 'Sending...' : t('userManagement.resetPassword')}
                    </button>
                    <button className="action-btn delete" onClick={() => handleToggleStatus(u.id)}>
                      {u.active ? 'Suspend' : 'Activate'}
                    </button>
                    <button className="action-btn delete" onClick={() => handleDeleteUser(u.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showAddUserModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            width: '90%',
            maxWidth: '500px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, color: '#1e40af' }}>Add New User</h3>
              <button
                onClick={() => setShowAddUserModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#64748b' }}
              >
                X
              </button>
            </div>

            <form onSubmit={handleAddUser}>
              <input
                type="text"
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
                placeholder="Full Name"
              />
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
                placeholder="Email Address"
              />
              <input
                type="password"
                required
                minLength={8}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
                placeholder="Initial Password"
              />
              <select
                required
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
              >
                <option value="ADMINISTRATOR">ADMINISTRATOR</option>
                <option value="MANAGER">MANAGER</option>
                <option value="ANALYST">ANALYST</option>
              </select>
              <input
                type="text"
                value={newUser.department}
                onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
                placeholder="Department"
              />
              <input
                type="tel"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '18px' }}
                placeholder="Phone Number"
              />
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  style={{ padding: '10px 20px', border: '1px solid #d1d5db', backgroundColor: 'white', borderRadius: '4px', cursor: 'pointer' }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 20px', border: 'none', backgroundColor: '#1e40af', color: 'white', borderRadius: '4px', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}
                  disabled={saving}
                >
                  {saving ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default UserManagement;
