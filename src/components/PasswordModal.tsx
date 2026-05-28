import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff, RefreshCw, KeyRound, Globe, User, Lock, FileText, Sliders } from 'lucide-react';
import { checkPasswordStrength as helperStrength, generatePassword } from '../utils/helpers';
import type { PasswordStrength, GeneratorOptions } from '../utils/helpers';
import { loadCategories } from '../categories';

interface PasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: any) => Promise<void>;
  editRecord?: any;
  userId?: string;
}

// Categories are loaded dynamically from localStorage (managed via SettingsPanel)

export const PasswordModal: React.FC<PasswordModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editRecord,
  userId,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');

  // Load categories from localStorage
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generator state
  const [showGenerator, setShowGenerator] = useState(false);
  const [genLength, setGenLength] = useState(16);
  const [includeUpper, setIncludeUpper] = useState(true);
  const [includeLower, setIncludeLower] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);

  // Password strength
  const [strength, setStrength] = useState<PasswordStrength>({
    score: 0, label: 'Weak', color: '#ff7675', percentage: 0
  });

  // Populate fields from editRecord (matches real DB schema)
  useEffect(() => {
    // Load categories from Supabase (with cache)
    if (userId) {
      loadCategories(userId).then(cats => {
        setAvailableCategories(cats);
        if (!editRecord) {
          setCategory(cats[0] || 'Other');
        }
      });
    }

    const defaultCat = availableCategories[0] || 'Other';

    if (editRecord) {
      setTitle(editRecord.title || '');
      setUrl(editRecord.url || '');
      setUsername(editRecord.username || '');
      setPassword(editRecord.password || '');
      setCategory(editRecord.category || defaultCat);
      setNotes(editRecord.notes || '');
    } else {
      setTitle('');
      setUrl('');
      setUsername('');
      setPassword('');
      setCategory(defaultCat);
      setNotes('');
    }
    setError(null);
    setShowPassword(false);
    setShowGenerator(false);
  }, [editRecord, isOpen, userId]);

  useEffect(() => {
    setStrength(helperStrength(password));
  }, [password]);

  if (!isOpen) return null;

  const handleGenerate = () => {
    const opts: GeneratorOptions = {
      length: genLength,
      includeUppercase: includeUpper,
      includeLowercase: includeLower,
      includeNumbers,
      includeSymbols,
    };
    setPassword(generatePassword(opts));
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required.'); return; }
    if (!password) { setError('Password is required.'); return; }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        id: editRecord?.id,
        title: title.trim(),
        url: url.trim(),           // mapped to real column "url"
        username: username.trim(),
        password: password,         // stored as plain text
        category,
        notes: notes.trim(),
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {editRecord ? 'Edit Password' : 'Add Password'}
          </h2>
          <button className="btn-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 160px)' }}
        >
          <div className="modal-body">
            {error && (
              <div className="alert-error">
                <span>{error}</span>
              </div>
            )}

            {/* Title */}
            <div className="form-group">
              <label className="form-label">Service Title *</label>
              <div className="input-wrapper">
                <KeyRound className="input-icon-left" size={16} />
                <input
                  type="text"
                  className="auth-input"
                  placeholder="e.g. Shopify, GitHub, Slack"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
            </div>

            {/* URL */}
            <div className="form-group">
              <label className="form-label">Website URL</label>
              <div className="input-wrapper">
                <Globe className="input-icon-left" size={16} />
                <input
                  type="text"
                  className="auth-input"
                  placeholder="e.g. shopify.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            {/* Username */}
            <div className="form-group">
              <label className="form-label">Username / Email</label>
              <div className="input-wrapper">
                <User className="input-icon-left" size={16} />
                <input
                  type="text"
                  className="auth-input"
                  placeholder="Username or email address"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            {/* Password with strength + generator toggle */}
            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="input-wrapper">
                <Lock className="input-icon-left" size={16} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="auth-input"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={saving}
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  style={{ right: '44px' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  type="button"
                  className={`input-icon-right icon-btn ${showGenerator ? 'btn-success-hover' : ''}`}
                  onClick={() => setShowGenerator(!showGenerator)}
                  tabIndex={-1}
                  title="Password Generator"
                >
                  <Sliders size={16} />
                </button>
              </div>

              {password && (
                <div className="strength-bar-container">
                  <div className="strength-bar-track">
                    <div
                      className="strength-bar-fill"
                      style={{ width: `${strength.percentage}%`, backgroundColor: strength.color }}
                    />
                  </div>
                  <span className="strength-label" style={{ color: strength.color }}>
                    Strength: {strength.label}
                  </span>
                </div>
              )}
            </div>

            {/* Password Generator */}
            {showGenerator && (
              <div className="generator-section">
                <div className="generator-header">
                  <span className="generator-title">Password Generator</span>
                  <button type="button" className="btn-generate" onClick={handleGenerate}>
                    <RefreshCw size={12} />
                    <span>Generate</span>
                  </button>
                </div>

                <div className="generator-slider-row">
                  <div className="slider-label-row">
                    <span>Length:</span>
                    <span className="slider-value">{genLength}</span>
                  </div>
                  <input
                    type="range"
                    className="generator-slider"
                    min="8"
                    max="32"
                    value={genLength}
                    onChange={(e) => setGenLength(parseInt(e.target.value))}
                  />
                </div>

                <div className="generator-options-grid">
                  {[
                    { label: 'Uppercase (A-Z)', val: includeUpper, set: setIncludeUpper },
                    { label: 'Lowercase (a-z)', val: includeLower, set: setIncludeLower },
                    { label: 'Numbers (0-9)', val: includeNumbers, set: setIncludeNumbers },
                    { label: 'Symbols (!@#)', val: includeSymbols, set: setIncludeSymbols },
                  ].map(({ label, val, set }) => (
                    <label key={label} className="checkbox-label">
                      <input
                        type="checkbox"
                        className="checkbox-input"
                        checked={val}
                        onChange={(e) => set(e.target.checked)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Category */}
            <div className="form-group">
              <label className="form-label">Category</label>
              <div className="modal-category-select">
                <select
                  className="auth-input modal-cat-dropdown"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  disabled={saving}
                >
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  {availableCategories.length === 0 && (
                    <option value="Other">Other</option>
                  )}
                </select>
              </div>
            </div>

            {/* Notes */}
            <div className="form-group">
              <label className="form-label">Notes (Optional)</label>
              <div className="input-wrapper">
                <FileText className="input-icon-left" style={{ top: '16px' }} size={16} />
                <textarea
                  className="auth-input"
                  placeholder="Notes, backup codes, security questions..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{ minHeight: '80px', paddingTop: '12px', paddingBottom: '12px', resize: 'vertical' }}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 24px' }}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
