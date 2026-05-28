import React, { useState } from 'react';
import { X, Plus, Trash2, Tag, RotateCcw, GripVertical, Loader2 } from 'lucide-react';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  onAddCategory: (name: string) => Promise<void>;
  onRemoveCategory: (name: string) => Promise<void>;
  onReorderCategories: (fromIndex: number, toIndex: number) => Promise<void>;
  onResetCategories: () => Promise<void>;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isOpen,
  onClose,
  categories,
  onAddCategory,
  onRemoveCategory,
  onReorderCategories,
  onResetCategories,
}) => {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [deletingName, setDeletingName] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleAdd = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) { setAddError('Category name cannot be empty.'); return; }
    if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setAddError('This category already exists.');
      return;
    }
    setAddError('');
    setAddLoading(true);
    try {
      await onAddCategory(trimmed);
      setNewCategoryName('');
    } catch (err: any) {
      setAddError(err?.message || 'Failed to add category.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemove = async (name: string) => {
    if (!confirm(`Delete category "${name}"? This won't delete passwords in it.`)) return;
    setDeletingName(name);
    try {
      await onRemoveCategory(name);
    } catch {
      // error silently logged in helper
    } finally {
      setDeletingName(null);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset to default categories? Custom categories will be removed.')) return;
    setResetLoading(true);
    try {
      await onResetCategories();
    } finally {
      setResetLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAdd();
  };

  // Drag-and-drop reorder
  const handleDragStart = (index: number) => setDragIndex(index);
  const handleDragOver = (e: React.DragEvent, index: number) => { e.preventDefault(); setDragOverIndex(index); };
  const handleDrop = async (toIndex: number) => {
    if (dragIndex === null || dragIndex === toIndex) {
      setDragIndex(null); setDragOverIndex(null); return;
    }
    const from = dragIndex;
    setDragIndex(null); setDragOverIndex(null);
    await onReorderCategories(from, toIndex);
  };
  const handleDragEnd = () => { setDragIndex(null); setDragOverIndex(null); };

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="settings-header">
          <div className="settings-header-left">
            <div className="settings-icon-box">
              <Tag size={18} />
            </div>
            <div>
              <h2 className="settings-title">Category Settings</h2>
              <p className="settings-subtitle">Categories are stored securely in your database</p>
            </div>
          </div>
          <button className="btn-close" onClick={onClose} title="Close">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="settings-body">
          {/* Add new category */}
          <div className="settings-section">
            <h3 className="settings-section-title">Add New Category</h3>
            <div className="settings-add-row">
              <div className="settings-input-wrapper">
                <Plus className="settings-input-icon" size={15} />
                <input
                  type="text"
                  className="settings-input"
                  placeholder="e.g. Cloud Services, VPN Accounts…"
                  value={newCategoryName}
                  onChange={e => { setNewCategoryName(e.target.value); setAddError(''); }}
                  onKeyDown={handleKeyDown}
                  maxLength={60}
                  disabled={addLoading}
                />
              </div>
              <button className="settings-add-btn" onClick={handleAdd} disabled={addLoading}>
                {addLoading ? <Loader2 size={15} className="settings-spin" /> : 'Add'}
              </button>
            </div>
            {addError && <p className="settings-error">{addError}</p>}
          </div>

          {/* Category list */}
          <div className="settings-section">
            <div className="settings-list-header">
              <h3 className="settings-section-title">
                All Categories
                <span className="settings-count">{categories.length}</span>
              </h3>
              <button className="settings-reset-btn" onClick={handleReset} disabled={resetLoading} title="Reset to defaults">
                {resetLoading ? <Loader2 size={12} className="settings-spin" /> : <RotateCcw size={13} />}
                Reset
              </button>
            </div>

            <p className="settings-hint">Drag rows to reorder • Click trash to delete</p>

            <ul className="settings-cat-list">
              {categories.map((cat, index) => (
                <li
                  key={cat}
                  className={`settings-cat-item ${dragOverIndex === index ? 'drag-over' : ''} ${dragIndex === index ? 'dragging' : ''}`}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={e => handleDragOver(e, index)}
                  onDrop={() => handleDrop(index)}
                  onDragEnd={handleDragEnd}
                >
                  <span className="settings-cat-grip"><GripVertical size={14} /></span>
                  <span className="settings-cat-num">{index + 1}</span>
                  <span className="settings-cat-name">{cat}</span>
                  <button
                    className="settings-cat-delete"
                    onClick={() => handleRemove(cat)}
                    title={`Delete "${cat}"`}
                    disabled={deletingName === cat}
                  >
                    {deletingName === cat
                      ? <Loader2 size={13} className="settings-spin" />
                      : <Trash2 size={13} />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
