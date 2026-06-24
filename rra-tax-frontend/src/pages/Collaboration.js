import React, { useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import { messagesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const ROLE_LABELS = {
  ADMINISTRATOR: 'Administrator',
  MANAGER: 'Manager',
  ANALYST: 'Analyst',
  VIEWER: 'Viewer',
};

const ROLE_ORDER = ['ADMINISTRATOR', 'MANAGER', 'ANALYST', 'VIEWER'];

const formatTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const getCounterpartId = (message, currentUserId) => {
  if (!message) return null;
  return message.senderId === currentUserId ? message.recipientId : message.senderId;
};

const getCounterpartName = (message, currentUserId) => {
  if (!message) return '';
  return message.senderId === currentUserId ? message.recipientName : message.senderName;
};

const getCounterpartRole = (message, currentUserId, contacts) => {
  const counterpartId = getCounterpartId(message, currentUserId);
  const contact = contacts.find((item) => item.id === counterpartId);
  return contact?.role || '';
};

const Collaboration = () => {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [contacts, setContacts] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [composeContactId, setComposeContactId] = useState(null);
  const [threadPartnerId, setThreadPartnerId] = useState(null);
  const [folder, setFolder] = useState('inbox');
  const [folderMessages, setFolderMessages] = useState([]);
  const [thread, setThread] = useState([]);
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingFolder, setLoadingFolder] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  const visibleContacts = useMemo(() => {
    return roleFilter === 'ALL'
      ? contacts
      : contacts.filter((contact) => contact.role === roleFilter);
  }, [contacts, roleFilter]);

  const canViewAll = user?.role === 'ADMINISTRATOR';

  const folderLabel = {
    inbox: 'Inbox',
    sent: 'Sent',
    all: 'All Messages',
  }[folder];

  const loadUnreadCount = async () => {
    try {
      const response = await messagesAPI.getUnreadCount();
      setUnreadCount(response?.data || 0);
    } catch (err) {
      setUnreadCount(0);
    }
  };

  const loadContacts = async () => {
    try {
      setLoadingContacts(true);
      const response = await messagesAPI.getContacts();
      const list = response?.data || [];
      setContacts(list);
      if (!composeContactId && list.length > 0) {
        setComposeContactId(list[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load contacts');
    } finally {
      setLoadingContacts(false);
    }
  };

  const loadFolderMessages = async (selectedFolder) => {
    try {
      setLoadingFolder(true);
      setError('');

      let response;
      if (selectedFolder === 'sent') {
        response = await messagesAPI.getSent();
      } else if (selectedFolder === 'all' && canViewAll) {
        response = await messagesAPI.getAll();
      } else {
        response = await messagesAPI.getInbox();
      }

      const list = response?.data || [];
      setFolderMessages(list);
    } catch (err) {
      setFolderMessages([]);
      setError(err.message || 'Failed to load messages');
    } finally {
      setLoadingFolder(false);
    }
  };

  const loadThread = async (partnerId) => {
    if (!partnerId) {
      setThread([]);
      return;
    }

    try {
      setThreadLoading(true);
      setError('');
      const response = await messagesAPI.getThread(partnerId);
      const messages = response?.data || [];
      setThread(messages);

      const unreadMessages = messages.filter(
        (message) => message.senderId === partnerId && message.recipientId === user?.id && !message.isRead,
      );

      await Promise.all(unreadMessages.map((message) => messagesAPI.markRead(message.id).catch(() => null)));
      if (unreadMessages.length > 0) {
        await loadUnreadCount();
      }
    } catch (err) {
      setError(err.message || 'Failed to load conversation');
      setThread([]);
    } finally {
      setThreadLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user) {
      return undefined;
    }

    loadContacts();
    loadUnreadCount();
    loadFolderMessages(folder);

    const intervalId = window.setInterval(() => {
      loadUnreadCount();
      loadFolderMessages(folder);
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [authLoading, user?.id, folder]);

  useEffect(() => {
    if (!user || authLoading) {
      return;
    }
    loadFolderMessages(folder);
  }, [folder, user?.id, authLoading]);

  useEffect(() => {
    if (visibleContacts.length === 0) {
      setComposeContactId(null);
      return;
    }

    const stillVisible = visibleContacts.some((contact) => contact.id === composeContactId);
    if (!stillVisible) {
      setComposeContactId(visibleContacts[0].id);
    }
  }, [visibleContacts, composeContactId]);

  useEffect(() => {
    if (threadPartnerId) {
      loadThread(threadPartnerId);
    } else {
      setThread([]);
    }
  }, [threadPartnerId]);

  const handleSendMessage = async (event) => {
    event.preventDefault();

    if (!composeContactId) {
      setError('Please choose a recipient first.');
      return;
    }

    if (!subject.trim() || !content.trim()) {
      setError('Subject and message are required.');
      return;
    }

    try {
      setSending(true);
      setError('');
      const response = await messagesAPI.sendMessage({
        recipientId: composeContactId,
        subject: subject.trim(),
        content: content.trim(),
      });

      if (response?.success) {
        setSubject('');
        setContent('');
        setStatusMessage(`Message sent to ${visibleContacts.find((c) => c.id === composeContactId)?.name || 'recipient'}.`);
        setFolder('sent');
        setThreadPartnerId(composeContactId);
        await loadFolderMessages('sent');
        await loadUnreadCount();
      }
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const openMessage = (message) => {
    const partnerId = getCounterpartId(message, user?.id);
    if (!partnerId) return;
    setThreadPartnerId(partnerId);
    setComposeContactId(partnerId);
  };

  const getFolderMessageTitle = (message) => {
    const partnerName = getCounterpartName(message, user?.id);
    const partnerRole = getCounterpartRole(message, user?.id, contacts);
    return partnerRole ? `${partnerName} (${ROLE_LABELS[partnerRole] || partnerRole})` : partnerName;
  };

  const currentRoleLabel = ROLE_LABELS[user?.role] || 'User';

  const folderTabs = canViewAll
    ? ['inbox', 'sent', 'all']
    : ['inbox', 'sent'];

  return (
    <MainLayout>
      <div style={{ marginBottom: '28px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0ea5e9 100%)',
          color: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.22)',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle at top right, rgba(255,255,255,0.22), transparent 30%), radial-gradient(circle at bottom left, rgba(255,255,255,0.10), transparent 25%)',
            pointerEvents: 'none',
          }} />
          <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '20px', alignItems: 'flex-start' }}>
            <div style={{ maxWidth: '700px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '7px 12px',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                fontSize: '12px',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '14px',
              }}>
                {t('collaboration.subtitle')}
              </div>
              <h1 style={{ margin: 0, fontSize: '34px', lineHeight: 1.15 }}>
                {t('collaboration.title')}
              </h1>
              <p style={{ margin: '12px 0 0', color: 'rgba(255,255,255,0.85)', fontSize: '15px', maxWidth: '640px' }}>
                Everyone can see what they received and what they sent. Administrators can also review all message traffic.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px', minWidth: '300px' }}>
              <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '18px', padding: '16px' }}>
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>Unread</div>
                <div style={{ fontSize: '28px', fontWeight: 700 }}>{unreadCount}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '18px', padding: '16px' }}>
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>Role</div>
                <div style={{ fontSize: '18px', fontWeight: 700, marginTop: '8px' }}>{currentRoleLabel}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '18px', padding: '16px' }}>
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>Inbox</div>
                <div style={{ fontSize: '28px', fontWeight: 700 }}>{folderMessages.length}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div style={{
          marginBottom: '18px',
          padding: '14px 16px',
          borderRadius: '14px',
          border: '1px solid #fecaca',
          background: '#fef2f2',
          color: '#b91c1c',
          fontWeight: 500,
        }}>
          {error}
        </div>
      )}

      {statusMessage && (
        <div style={{
          marginBottom: '18px',
          padding: '14px 16px',
          borderRadius: '14px',
          border: '1px solid #bbf7d0',
          background: '#f0fdf4',
          color: '#166534',
          fontWeight: 500,
        }}>
          {statusMessage}
        </div>
      )}

      <div className="message-center-grid" style={{
        display: 'grid',
        gridTemplateColumns: '360px minmax(0, 1fr)',
        gap: '20px',
      }}>
        <aside className="message-contact-list" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}>
          <div style={{
            background: 'white',
            borderRadius: '22px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '18px 20px',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
            }}>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>Compose Message</div>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                Pick a recipient and send a new message.
              </div>
            </div>

            <div style={{ padding: '16px 20px', borderBottom: '1px solid #eef2f7' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>
                Role filter
              </label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 12px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  background: 'white',
                  fontSize: '14px',
                }}
              >
                <option value="ALL">All roles</option>
                {ROLE_ORDER.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
              {loadingContacts ? (
                <div style={{ padding: '24px', color: '#64748b' }}>Loading contacts...</div>
              ) : visibleContacts.length === 0 ? (
                <div style={{ padding: '24px', color: '#64748b' }}>
                  No contacts available for this filter.
                </div>
              ) : (
                visibleContacts.map((contact) => {
                  const active = contact.id === composeContactId;
                  return (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => setComposeContactId(contact.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '16px 20px',
                        border: 'none',
                        borderBottom: '1px solid #f1f5f9',
                        background: active ? 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)' : 'white',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{contact.name}</div>
                          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>{contact.email}</div>
                        </div>
                        <span style={{
                          padding: '5px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: contact.role === 'ADMINISTRATOR' ? '#fee2e2'
                            : contact.role === 'MANAGER' ? '#ffedd5'
                            : contact.role === 'ANALYST' ? '#dcfce7'
                            : '#e0f2fe',
                          color: contact.role === 'ADMINISTRATOR' ? '#b91c1c'
                            : contact.role === 'MANAGER' ? '#c2410c'
                            : contact.role === 'ANALYST' ? '#166534'
                            : '#075985',
                        }}>
                          {ROLE_LABELS[contact.role] || contact.role}
                        </span>
                      </div>
                      <div style={{ marginTop: '10px', fontSize: '12px', color: '#475569' }}>
                        {contact.department || 'No department'} {contact.active ? '• Active' : '• Inactive'}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '22px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '18px 20px',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
            }}>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>Message Folders</div>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                View messages you received, sent, or all messages if you are an administrator.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', padding: '14px 16px', flexWrap: 'wrap', borderBottom: '1px solid #eef2f7' }}>
              {folderTabs.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFolder(item)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '999px',
                    border: '1px solid',
                    borderColor: folder === item ? '#1d4ed8' : '#cbd5e1',
                    background: folder === item ? '#dbeafe' : 'white',
                    color: folder === item ? '#1d4ed8' : '#475569',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {item === 'inbox' ? 'Inbox' : item === 'sent' ? 'Sent' : 'All'}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
              {loadingFolder ? (
                <div style={{ padding: '24px', color: '#64748b' }}>Loading {folderLabel.toLowerCase()}...</div>
              ) : folderMessages.length === 0 ? (
                <div style={{ padding: '24px', color: '#64748b' }}>
                  No messages in {folderLabel.toLowerCase()}.
                </div>
              ) : (
                folderMessages.map((message) => {
                  const active = threadPartnerId === getCounterpartId(message, user?.id);
                  const counterpartName = getCounterpartName(message, user?.id);
                  const counterpartRole = getCounterpartRole(message, user?.id, contacts);
                  const isInbox = message.recipientId === user?.id;

                  return (
                    <button
                      key={message.id}
                      type="button"
                      onClick={() => openMessage(message)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '16px 20px',
                        border: 'none',
                        borderBottom: '1px solid #f1f5f9',
                        background: active ? 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)' : 'white',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                            <strong style={{ color: '#0f172a' }}>{message.subject}</strong>
                            <span style={{
                              padding: '4px 8px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: isInbox && !message.isRead ? '#dbeafe' : '#e2e8f0',
                              color: isInbox && !message.isRead ? '#1d4ed8' : '#475569',
                            }}>
                              {isInbox ? (message.isRead ? 'Read' : 'New') : 'Sent'}
                            </span>
                          </div>
                          <div style={{ fontSize: '13px', color: '#475569', marginBottom: '6px' }}>
                            {isInbox ? `From ${counterpartName}` : `To ${counterpartName}`}
                            {counterpartRole ? ` (${ROLE_LABELS[counterpartRole] || counterpartRole})` : ''}
                          </div>
                          <div style={{
                            fontSize: '13px',
                            color: '#334155',
                            lineHeight: 1.5,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}>
                            {message.content}
                          </div>
                        </div>
                        <div style={{ minWidth: '120px', textAlign: 'right' }}>
                          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>
                            {formatTime(message.createdAt)}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>
                            {isInbox ? 'Inbox' : 'Sent'}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        <section className="message-thread-panel" style={{
          background: 'white',
          borderRadius: '22px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '760px',
        }}>
          <div style={{
            padding: '18px 22px',
            borderBottom: '1px solid #e2e8f0',
            background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                {threadPartnerId
                  ? `Conversation with ${contacts.find((contact) => contact.id === threadPartnerId)?.name || 'selected user'}`
                  : 'Conversation'}
              </div>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                {threadPartnerId
                  ? `${ROLE_LABELS[contacts.find((contact) => contact.id === threadPartnerId)?.role] || ''} ${contacts.find((contact) => contact.id === threadPartnerId)?.email || ''}`
                  : 'Choose a message or recipient to open the thread.'}
              </div>
            </div>
            <div style={{
              padding: '8px 12px',
              borderRadius: '999px',
              background: '#e0f2fe',
              color: '#075985',
              fontSize: '12px',
              fontWeight: 700,
            }}>
              {thread.length} messages
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '22px', background: '#f8fafc' }}>
            {threadLoading ? (
              <div style={{ color: '#64748b' }}>Loading conversation...</div>
            ) : threadPartnerId ? (
              thread.length === 0 ? (
                <div style={{
                  border: '1px dashed #cbd5e1',
                  borderRadius: '18px',
                  background: 'white',
                  padding: '28px',
                  color: '#64748b',
                  textAlign: 'center',
                }}>
                  No messages yet in this conversation. Use the composer below to start one.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {thread.map((message) => {
                    const isMine = message.senderId === user?.id;
                    return (
                      <div
                        key={message.id}
                        style={{
                          display: 'flex',
                          justifyContent: isMine ? 'flex-end' : 'flex-start',
                        }}
                      >
                        <div style={{
                          maxWidth: '78%',
                          background: isMine ? 'linear-gradient(135deg, #1d4ed8 0%, #0ea5e9 100%)' : 'white',
                          color: isMine ? 'white' : '#0f172a',
                          borderRadius: isMine ? '18px 18px 6px 18px' : '18px 18px 18px 6px',
                          padding: '16px 18px',
                          boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
                          border: isMine ? 'none' : '1px solid #e2e8f0',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
                            <strong style={{ fontSize: '13px' }}>{message.subject}</strong>
                            <span style={{ fontSize: '11px', opacity: 0.8 }}>{formatTime(message.createdAt)}</span>
                          </div>
                          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '14px' }}>
                            {message.content}
                          </div>
                          <div style={{
                            marginTop: '12px',
                            fontSize: '11px',
                            opacity: 0.85,
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '12px',
                            flexWrap: 'wrap',
                          }}>
                            <span>
                              From {isMine ? 'you' : message.senderName} to {isMine ? message.recipientName : 'you'}
                            </span>
                            <span>{message.isRead ? 'Read' : 'Unread'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <div style={{
                border: '1px dashed #cbd5e1',
                borderRadius: '18px',
                background: 'white',
                padding: '28px',
                color: '#64748b',
                textAlign: 'center',
              }}>
                Choose a message from Inbox, Sent, or All Messages to open the thread.
              </div>
            )}
          </div>

          <div style={{
            borderTop: '1px solid #e2e8f0',
            padding: '20px',
            background: 'white',
          }}>
            <form onSubmit={handleSendMessage}>
              <div className="message-compose-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Type a subject"
                    disabled={!composeContactId || sending}
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
                    Recipient
                  </label>
                  <input
                    type="text"
                    value={visibleContacts.find((contact) => contact.id === composeContactId)
                      ? `${visibleContacts.find((contact) => contact.id === composeContactId).name} (${ROLE_LABELS[visibleContacts.find((contact) => contact.id === composeContactId).role] || visibleContacts.find((contact) => contact.id === composeContactId).role})`
                      : ''}
                    readOnly
                    placeholder="Select a contact"
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      fontSize: '14px',
                      color: '#334155',
                    }}
                  />
                </div>
              </div>

              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
                Message
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your message here..."
                rows="5"
                disabled={!composeContactId || sending}
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '16px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  resize: 'vertical',
                  minHeight: '120px',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', alignItems: 'center', marginTop: '14px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '13px', color: '#64748b' }}>
                  Messages stay in the system for both sender and recipient.
                </div>
                <button
                  type="submit"
                  disabled={!composeContactId || sending}
                  style={{
                    padding: '12px 18px',
                    borderRadius: '14px',
                    border: 'none',
                    background: !composeContactId || sending
                      ? '#94a3b8'
                      : 'linear-gradient(135deg, #1d4ed8 0%, #0ea5e9 100%)',
                    color: 'white',
                    fontWeight: 700,
                    cursor: !composeContactId || sending ? 'not-allowed' : 'pointer',
                    boxShadow: !composeContactId || sending ? 'none' : '0 14px 24px rgba(29, 78, 216, 0.24)',
                  }}
                >
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </MainLayout>
  );
};

export default Collaboration;
