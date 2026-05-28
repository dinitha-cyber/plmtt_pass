import { useState, useEffect, useCallback } from 'react';
import { supabase, PASSWORD_TABLE } from './supabaseClient';
import type { PasswordRecord } from './supabaseClient';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { PasswordModal } from './components/PasswordModal';
import { useSessionGuard } from './hooks/useSessionGuard';
import { clearCategoryCache } from './categories';

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [passwords, setPasswords] = useState<PasswordRecord[]>([]);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);

  // ----------------------------------------------------------------
  // Logout (centralised — called by user action AND session guard)
  // ----------------------------------------------------------------
  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    clearCategoryCache();   // clear category cache on logout
    setSession(null);
    setPasswords([]);
    setIsModalOpen(false);
    setEditingRecord(null);
  }, []);

  // ----------------------------------------------------------------
  // Security: inactivity auto-logout + tab-hidden lock
  // Only active when a session exists
  // ----------------------------------------------------------------
  useSessionGuard(session ? handleLogout : () => {});

  // ----------------------------------------------------------------
  // Sync auth state
  // ----------------------------------------------------------------
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }: any) => {
      setSession(currentSession);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: string, newSession: any) => {
      setSession(newSession);
      if (!newSession) {
        setPasswords([]);
        clearCategoryCache();
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // ----------------------------------------------------------------
  // Fetch passwords from Supabase
  // ----------------------------------------------------------------
  const fetchPasswords = async () => {
    try {
      const { data, error } = await supabase
        .from(PASSWORD_TABLE)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching passwords:', error);
        return;
      }
      setPasswords(data || []);
    } catch (err) {
      console.error('Unexpected error fetching passwords:', err);
    }
  };

  useEffect(() => {
    if (session) fetchPasswords();
  }, [session]);

  const handleLoginSuccess = (newSession: any) => {
    setSession(newSession);
  };

  // ----------------------------------------------------------------
  // Save password (plaintext — RLS enforced on server)
  // ----------------------------------------------------------------
  const handleSavePassword = async (recordData: any) => {
    const payload: Partial<PasswordRecord> = {
      title: recordData.title,
      url: recordData.url,
      username: recordData.username,
      password: recordData.password,
      category: recordData.category,
      notes: recordData.notes,
      user_id: session?.user?.id,
    };

    if (recordData.id) {
      const { error } = await supabase
        .from(PASSWORD_TABLE)
        .update(payload)
        .eq('id', recordData.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from(PASSWORD_TABLE)
        .insert(payload);
      if (error) throw error;
    }

    await fetchPasswords();
  };

  const handleDeletePassword = async (id: string) => {
    try {
      const { error } = await supabase
        .from(PASSWORD_TABLE)
        .delete()
        .eq('id', id);
      if (error) throw error;
      setPasswords(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      console.error('Failed to delete credential:', err);
    }
  };

  const openAddModal = () => {
    setEditingRecord(null);
    setIsModalOpen(true);
  };

  const openEditModal = (record: PasswordRecord) => {
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  // ----------------------------------------------------------------
  // Loading screen
  // ----------------------------------------------------------------
  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-app)',
          gap: '12px'
        }}
      >
        <svg
          style={{ animation: 'spin 1s linear infinite', width: '40px', height: '40px', color: 'var(--primary)' }}
          fill="none" viewBox="0 0 24 24"
        >
          <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '15px' }}>
          Loading Vault...
        </span>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <>
      {!session ? (
        <Login onLoginSuccess={handleLoginSuccess} />
      ) : (
        <Dashboard
          session={session}
          passwords={passwords}
          onLogout={handleLogout}
          onAddPassword={openAddModal}
          onEditPassword={openEditModal}
          onDeletePassword={handleDeletePassword}
        />
      )}

      <PasswordModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSavePassword}
        editRecord={editingRecord}
        userId={session?.user?.id}
      />
    </>
  );
}

export default App;
