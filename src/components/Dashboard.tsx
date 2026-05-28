import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search, Plus, LogOut, ExternalLink, Copy, Eye, EyeOff, Edit3, Trash2,
  ShieldCheck, ShieldAlert, KeyRound, Check, FileText, Database, Settings2,
  ChevronDown, X as XIcon, Tag
} from 'lucide-react';
import type { PasswordRecord } from '../supabaseClient';
import { checkPasswordStrength, getFaviconUrl } from '../utils/helpers';
import { loadCategories, addCategory, removeCategory, reorderCategories, resetToDefaults } from '../categories';
import { SettingsPanel } from './SettingsPanel';
import { useClipboardClear } from '../hooks/useSessionGuard';

interface DashboardProps {
  session: any;
  passwords: PasswordRecord[];
  onLogout: () => void;
  onAddPassword: () => void;
  onEditPassword: (record: PasswordRecord) => void;
  onDeletePassword: (id: string) => Promise<void>;
}

export const Dashboard: React.FC<DashboardProps> = ({
  session,
  passwords,
  onLogout,
  onAddPassword,
  onEditPassword,
  onDeletePassword,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [visiblePasswordsMap, setVisiblePasswordsMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterSearch, setFilterSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterDropdownRef = useRef<HTMLDivElement>(null);
  const filterSearchRef = useRef<HTMLInputElement>(null);
  const userId: string = session?.user?.id || '';

  const { secureCopy } = useClipboardClear();

  // Load categories from Supabase (with localStorage cache)
  useEffect(() => {
    if (!userId) return;
    setCategoriesLoading(true);
    loadCategories(userId, (refreshed) => {
      // Background refresh arrived
      setCategories(refreshed);
    }).then(cats => {
      setCategories(cats);
      setCategoriesLoading(false);
    });
  }, [userId]);

  // Keyboard shortcut Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') setIsFilterOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close filter dropdown when clicking outside
  useEffect(() => {
    if (!isFilterOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
        setFilterSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFilterOpen]);

  // Auto-focus search box when filter opens
  useEffect(() => {
    if (isFilterOpen) {
      setTimeout(() => filterSearchRef.current?.focus(), 50);
    }
  }, [isFilterOpen]);

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswordsMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (text: string, type: 'user' | 'pass', recordId: string) => {
    if (!text) return;
    secureCopy(text); // auto-clears after 15 seconds
    const key = `${type}-${recordId}`;
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // -------------------------------------------------------
  // Category management (wired to Supabase)
  // -------------------------------------------------------
  const handleAddCategory = useCallback(async (name: string): Promise<void> => {
    const updated = await addCategory(userId, categories, name);
    setCategories(updated);
  }, [userId, categories]);

  const handleRemoveCategory = useCallback(async (name: string): Promise<void> => {
    const updated = await removeCategory(userId, categories, name);
    setCategories(updated);
    if (selectedCategory === name) setSelectedCategory('All');
  }, [userId, categories, selectedCategory]);

  const handleReorderCategories = useCallback(async (fromIndex: number, toIndex: number): Promise<void> => {
    const updated = await reorderCategories(userId, categories, fromIndex, toIndex);
    setCategories(updated);
  }, [userId, categories]);

  const handleResetCategories = useCallback(async (): Promise<void> => {
    const updated = await resetToDefaults(userId);
    setCategories(updated);
    setSelectedCategory('All');
  }, [userId]);

  // -------------------------------------------------------
  // Security Audit Statistics
  // -------------------------------------------------------
  const totalCount = passwords.length;
  const strengthMetrics = passwords.map(pwd => checkPasswordStrength(pwd.password || ''));

  const averageStrengthPercentage = totalCount > 0
    ? Math.round(strengthMetrics.reduce((acc, m) => acc + m.percentage, 0) / totalCount)
    : 100;

  const weakCount = strengthMetrics.filter(m => m.score <= 1).length;
  const strongCount = strengthMetrics.filter(m => m.score >= 3).length;

  const passwordCounts: Record<string, number> = {};
  passwords.forEach(pwd => {
    const p = pwd.password || '';
    if (p) passwordCounts[p] = (passwordCounts[p] || 0) + 1;
  });
  const reusedCount = passwords.filter(pwd => {
    const p = pwd.password || '';
    return p && passwordCounts[p] > 1;
  }).length;

  // -------------------------------------------------------
  // Filtering
  // -------------------------------------------------------
  const filteredPasswords = passwords.filter(pwd => {
    const matchesCategory = selectedCategory === 'All' || pwd.category === selectedCategory;
    const matchesSearch =
      pwd.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pwd.url || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pwd.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pwd.notes || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const allCategoryOptions = ['All', ...categories];

  const getCategoryCount = (cat: string) => {
    if (cat === 'All') return totalCount;
    return passwords.filter(p => p.category === cat).length;
  };

  // Circular gauge
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (averageStrengthPercentage / 100) * circumference;

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-icon">
            <KeyRound size={22} />
          </div>
          <div>
            <h2 className="logo-text">SecurePass</h2>
            <span className="logo-tag">PLMTT IT VAULT</span>
          </div>
        </div>

        <div className="sidebar-content">
          <div>
            <h3 className="menu-title">Vault Categories</h3>
            {categoriesLoading ? (
              <div className="sidebar-cats-loading">Loading…</div>
            ) : (
              <ul className="menu-list">
                {allCategoryOptions.map(cat => (
                  <li
                    key={cat}
                    className={`menu-item ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    <span className="menu-item-left">{cat}</span>
                    <span className="menu-badge">{getCategoryCount(cat)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Security Gauge Card */}
          <div className="sidebar-security-card">
            <div className="security-gauge-wrapper">
              <svg className="security-gauge-svg">
                <circle className="security-gauge-bg" cx="45" cy="45" r={radius} />
                <circle
                  className="security-gauge-val"
                  cx="45"
                  cy="45"
                  r={radius}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="security-gauge-text">{averageStrengthPercentage}%</div>
            </div>
            <h4 className="sidebar-security-title">Vault Health</h4>
            <p className="sidebar-security-subtitle">
              {averageStrengthPercentage >= 80 ? 'Excellent Security'
                : averageStrengthPercentage >= 50 ? 'Moderate Security'
                : 'Action Required'}
            </p>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {session.user?.email ? session.user.email.charAt(0).toUpperCase() : 'P'}
            </div>
            <div className="user-info">
              <span className="user-name">PLMTT Administrator</span>
              <span className="user-email">{session.user?.email}</span>
            </div>
          </div>
          <button className="btn-logout" onClick={onLogout} title="Sign Out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="main-header">
          <div className="header-title-area">
            <h1 className="page-title">{selectedCategory} Vault</h1>
            <p className="page-subtitle">Manage your company credentials securely.</p>
          </div>

          <div className="header-actions">
            <div className="search-container">
              <Search className="search-icon" size={16} />
              <input
                ref={searchInputRef}
                type="text"
                className="search-input"
                placeholder="Search passwords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <span className="search-shortcut">Ctrl K</span>
            </div>

            {/* ── Category Filter Dropdown ── */}
            <div className="filter-dropdown-root" ref={filterDropdownRef}>
              <button
                className={`filter-dropdown-trigger ${selectedCategory !== 'All' ? 'has-filter' : ''}`}
                onClick={() => { setIsFilterOpen(v => !v); setFilterSearch(''); }}
                title="Filter by category"
              >
                <Tag size={15} />
                <span className="filter-trigger-label">
                  {selectedCategory === 'All' ? 'All Categories' : selectedCategory}
                </span>
                {selectedCategory !== 'All' && (
                  <span
                    className="filter-trigger-clear"
                    role="button"
                    title="Clear filter"
                    onClick={e => { e.stopPropagation(); setSelectedCategory('All'); setIsFilterOpen(false); }}
                  >
                    <XIcon size={12} />
                  </span>
                )}
                <ChevronDown size={14} className={`filter-chevron ${isFilterOpen ? 'open' : ''}`} />
              </button>

              {isFilterOpen && (
                <div className="filter-dropdown-panel">
                  {/* Search inside dropdown */}
                  <div className="filter-dropdown-search-row">
                    <Search size={13} className="filter-dropdown-search-icon" />
                    <input
                      ref={filterSearchRef}
                      type="text"
                      className="filter-dropdown-search"
                      placeholder="Search categories…"
                      value={filterSearch}
                      onChange={e => setFilterSearch(e.target.value)}
                      autoComplete="off"
                    />
                    {filterSearch && (
                      <button className="filter-dropdown-search-clear" onClick={() => setFilterSearch('')}>
                        <XIcon size={11} />
                      </button>
                    )}
                  </div>

                  {/* Category list */}
                  <ul className="filter-dropdown-list">
                    {allCategoryOptions
                      .filter(cat => cat.toLowerCase().includes(filterSearch.toLowerCase()))
                      .map(cat => {
                        const count = getCategoryCount(cat);
                        const isActive = selectedCategory === cat;
                        return (
                          <li
                            key={cat}
                            className={`filter-dropdown-item ${isActive ? 'active' : ''}`}
                            onClick={() => { setSelectedCategory(cat); setIsFilterOpen(false); setFilterSearch(''); }}
                          >
                            <span className="filter-dropdown-item-name">{cat}</span>
                            <span className={`filter-dropdown-item-count ${isActive ? 'active' : ''}`}>
                              {count}
                            </span>
                          </li>
                        );
                      })}
                    {allCategoryOptions.filter(cat => cat.toLowerCase().includes(filterSearch.toLowerCase())).length === 0 && (
                      <li className="filter-dropdown-empty">No categories match</li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <button
              className="btn-settings"
              onClick={() => setIsSettingsOpen(true)}
              title="Category Settings"
            >
              <Settings2 size={17} />
              <span>Settings</span>
            </button>

            <button className="btn-add-pass" onClick={onAddPassword}>
              <Plus size={18} />
              <span>Add Password</span>
            </button>
          </div>
        </header>

        {/* ── Active Filter Breadcrumb (shown when a category is selected) ── */}
        {selectedCategory !== 'All' && (
          <div className="active-filter-bar">
            <Tag size={13} className="active-filter-icon" />
            <span className="active-filter-label">Filtering by:</span>
            <span className="active-filter-value">{selectedCategory}</span>
            <span className="active-filter-count">{getCategoryCount(selectedCategory)} entries</span>
            <button
              className="active-filter-clear"
              onClick={() => setSelectedCategory('All')}
              title="Clear filter"
            >
              <XIcon size={13} />
              Clear
            </button>
          </div>
        )}

        {/* Security Audit Panel */}
        <section className="audit-panel">
          <div className="audit-card">
            <div className="audit-icon-box" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
              <Database size={22} />
            </div>
            <div className="audit-info">
              <span className="audit-value">{totalCount}</span>
              <span className="audit-label">Total Credentials</span>
            </div>
          </div>

          <div className="audit-card">
            <div className="audit-icon-box" style={{ backgroundColor: weakCount > 0 ? 'var(--danger-light)' : 'var(--primary-light)', color: weakCount > 0 ? 'var(--danger)' : 'var(--primary)' }}>
              <ShieldAlert size={22} />
            </div>
            <div className="audit-info">
              <span className="audit-value" style={{ color: weakCount > 0 ? 'var(--danger)' : 'inherit' }}>{weakCount}</span>
              <span className="audit-label">Weak Passwords</span>
            </div>
          </div>

          <div className="audit-card">
            <div className="audit-icon-box" style={{ backgroundColor: reusedCount > 0 ? 'var(--warning-light)' : 'var(--primary-light)', color: reusedCount > 0 ? '#f1c40f' : 'var(--primary)' }}>
              <KeyRound size={22} />
            </div>
            <div className="audit-info">
              <span className="audit-value" style={{ color: reusedCount > 0 ? '#f1c40f' : 'inherit' }}>{reusedCount}</span>
              <span className="audit-label">Reused Passwords</span>
            </div>
          </div>

          <div className="audit-card">
            <div className="audit-icon-box" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
              <ShieldCheck size={22} />
            </div>
            <div className="audit-info">
              <span className="audit-value" style={{ color: 'var(--primary)' }}>{strongCount}</span>
              <span className="audit-label">Strong Passwords</span>
            </div>
          </div>
        </section>

        {/* Password Grid */}
        {filteredPasswords.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <KeyRound size={32} />
            </div>
            <h3 className="empty-state-title">No passwords found</h3>
            <p className="empty-state-subtitle">
              {searchTerm
                ? `No credentials matched "${searchTerm}".`
                : selectedCategory !== 'All'
                ? `No passwords in category "${selectedCategory}" yet.`
                : 'Your vault is empty. Add your first credential!'}
            </p>
            <button className="btn-add-pass" style={{ margin: '0 auto' }} onClick={onAddPassword}>
              <Plus size={18} />
              <span>Add Password</span>
            </button>
          </div>
        ) : (
          <div className="password-grid">
            {filteredPasswords.map(pwd => {
              const strengthInfo = checkPasswordStrength(pwd.password || '');
              const favicon = getFaviconUrl(pwd.url || '');
              const cleanTitle = pwd.title || 'Untitled';
              const showDecrypted = visiblePasswordsMap[pwd.id] || false;

              return (
                <div key={pwd.id} className="password-card">
                  <div className="card-header">
                    <div className="favicon-wrapper" style={{ position: 'relative' }}>
                      {favicon && (
                        <img
                          src={favicon}
                          alt=""
                          className="favicon-image"
                          style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                      )}
                      <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
                        {cleanTitle.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    <div className="card-title-area">
                      <h3 className="card-title">{cleanTitle}</h3>
                      {pwd.url ? (
                        <a
                          href={pwd.url.startsWith('http') ? pwd.url : `https://${pwd.url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="card-subtitle"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
                        >
                          {pwd.url}
                          <ExternalLink size={10} />
                        </a>
                      ) : (
                        <span className="card-subtitle">No URL</span>
                      )}
                    </div>

                    <span className="category-tag">{pwd.category || 'Other'}</span>
                  </div>

                  <div className="card-body">
                    {/* Username row */}
                    <div className="card-row">
                      <span className="card-label">Username</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="card-value" title={pwd.username || ''}>{pwd.username || '—'}</span>
                        {pwd.username && (
                          <button
                            className={`icon-btn tooltip ${copiedId === `user-${pwd.id}` ? 'show' : ''}`}
                            onClick={() => handleCopy(pwd.username || '', 'user', pwd.id)}
                            title="Copy Username"
                          >
                            {copiedId === `user-${pwd.id}` ? <Check size={14} style={{ color: 'var(--primary)' }} /> : <Copy size={14} />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Password row */}
                    <div className="card-row">
                      <span className="card-label">Password</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="card-value">
                          {showDecrypted ? (pwd.password || '—') : <span className="password-hidden-dots">••••••••</span>}
                        </span>
                        {pwd.password && (
                          <>
                            <button className="icon-btn" onClick={() => togglePasswordVisibility(pwd.id)} title={showDecrypted ? 'Hide' : 'Show'}>
                              {showDecrypted ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              className={`icon-btn tooltip ${copiedId === `pass-${pwd.id}` ? 'show' : ''}`}
                              onClick={() => handleCopy(pwd.password || '', 'pass', pwd.id)}
                              title="Copy Password (auto-clears in 15s)"
                            >
                              {copiedId === `pass-${pwd.id}` ? <Check size={14} style={{ color: 'var(--primary)' }} /> : <Copy size={14} />}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Strength indicator */}
                    <div className="card-row" style={{ marginTop: '4px' }}>
                      <span className="card-label">Strength</span>
                      <span style={{ fontSize: '11px', fontWeight: 'bold', color: strengthInfo.color }}>{strengthInfo.label}</span>
                    </div>
                  </div>

                  {/* Notes */}
                  {pwd.notes && (
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', gap: '6px' }}>
                      <FileText size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '260px' }}>
                        {pwd.notes}
                      </span>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="card-actions">
                    <button className="icon-btn btn-success-hover" onClick={() => onEditPassword(pwd)} title="Edit">
                      <Edit3 size={15} />
                    </button>
                    <button
                      className="icon-btn btn-delete"
                      onClick={() => { if (confirm(`Delete "${pwd.title}"?`)) onDeletePassword(pwd.id); }}
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        categories={categories}
        onAddCategory={handleAddCategory}
        onRemoveCategory={handleRemoveCategory}
        onReorderCategories={handleReorderCategories}
        onResetCategories={handleResetCategories}
      />
    </div>
  );
};
