import React, { useEffect, useState, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { Button, Modal, PageHeader, EmptyState, Badge } from '../components/UI';
import './ListsPage.css';

const ACCEPTED = '.csv,.xls,.xlsx';

export default function ListsPage() {
  const [lists, setLists]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [uploading, setUploading]   = useState(false);
  const [selectedList, setSelected] = useState(null);  // For detail modal
  const [deleteId, setDeleteId]     = useState(null);
  const [deleting, setDeleting]     = useState(false);
  const [activeAgent, setActiveAgent] = useState(0);   // Tab index in detail view
  const [dragOver, setDragOver]     = useState(false);
  const fileRef = useRef(null);

  /* ── Fetch lists ────────────────────────────────────── */
  const fetchLists = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/lists');
      setLists(data.lists || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load lists');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLists(); }, [fetchLists]);

  /* ── Upload handler ─────────────────────────────────── */
  const handleUpload = async (file) => {
    if (!file) return;

    // Client-side extension validation
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xls', 'xlsx'].includes(ext)) {
      toast.error('Only CSV, XLS, and XLSX files are accepted');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    const toastId = toast.loading(`Uploading ${file.name}…`);
    try {
      const { data } = await api.post('/lists', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message || 'List uploaded and distributed!', { id: toastId });
      fetchLists();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed', { id: toastId });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  /* ── Drag-and-drop ──────────────────────────────────── */
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  };

  /* ── Delete list ────────────────────────────────────── */
  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/lists/${deleteId}`);
      toast.success('List deleted');
      setDeleteId(null);
      fetchLists();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  /* ── Open detail ────────────────────────────────────── */
  const openDetail = (list) => {
    setSelected(list);
    setActiveAgent(0);
  };

  /* ── Render ─────────────────────────────────────────── */
  return (
    <div className="lists-page">
      <PageHeader
        title="Task Lists"
        subtitle="Upload CSV files and distribute tasks equally among all active agents."
      />

      {/* Upload zone */}
      <div
        className={`upload-zone ${dragOver ? 'upload-zone--drag' : ''} ${uploading ? 'upload-zone--uploading' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED}
          style={{ display: 'none' }}
          onChange={(e) => handleUpload(e.target.files?.[0])}
        />
        <div className="upload-zone__icon">
          {uploading ? <SpinnerIcon /> : <UploadIcon />}
        </div>
        <div className="upload-zone__text">
          {uploading ? (
            <span>Processing your file…</span>
          ) : (
            <>
              <span className="upload-zone__title">
                {dragOver ? 'Drop your file here' : 'Drag & drop or click to upload'}
              </span>
              <span className="upload-zone__hint">Accepts CSV, XLS, XLSX — max 10 MB</span>
            </>
          )}
        </div>
        {!uploading && (
          <div className="upload-zone__format-tags">
            <span className="format-tag">CSV</span>
            <span className="format-tag">XLS</span>
            <span className="format-tag">XLSX</span>
          </div>
        )}
      </div>

      {/* CSV format guide */}
      <div className="csv-guide">
        <span className="csv-guide__label">Required columns:</span>
        <code>FirstName</code>
        <code>Phone</code>
        <code>Notes</code>
      </div>

      {/* Lists table */}
      <div className="lists-section">
        <h2 className="lists-section__title">Upload History</h2>

        {loading ? (
          <div className="lists-skeleton">
            {[1,2,3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 72, borderRadius: 12 }} />
            ))}
          </div>
        ) : lists.length === 0 ? (
          <EmptyState
            icon={<ListIcon />}
            title="No lists uploaded yet"
            description="Upload a CSV file above to distribute tasks among your agents."
          />
        ) : (
          <div className="lists-table-wrap animate-fadeIn">
            <table className="lists-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Total Tasks</th>
                  <th>Agents</th>
                  <th>Uploaded By</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lists.map((list) => (
                  <tr
                    key={list._id}
                    className="lists-table__row"
                    onClick={() => openDetail(list)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <div className="list-file-cell">
                        <div className="list-file-icon"><FileIcon /></div>
                        <span className="list-file-name">{list.fileName}</span>
                      </div>
                    </td>
                    <td>
                      <Badge variant="accent">{list.totalItems} tasks</Badge>
                    </td>
                    <td className="list-agents-col">
                      {list.distribution?.map((d, i) => (
                        <span key={i} className="list-agent-chip" title={d.agent?.name}>
                          {d.agent?.name?.[0]?.toUpperCase() || '?'}
                        </span>
                      ))}
                    </td>
                    <td className="list-meta">{list.uploadedBy?.name || '—'}</td>
                    <td className="list-meta">{new Date(list.createdAt).toLocaleDateString()}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="list-action-btn list-action-btn--view"
                          onClick={() => openDetail(list)}
                          title="View distribution"
                        >
                          <EyeIcon />
                        </button>
                        <button
                          className="list-action-btn list-action-btn--delete"
                          onClick={() => setDeleteId(list._id)}
                          title="Delete list"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="lists-table__footer">
              {lists.length} list{lists.length !== 1 ? 's' : ''} ·{' '}
              {lists.reduce((s, l) => s + l.totalItems, 0)} total tasks
            </div>
          </div>
        )}
      </div>

      {/* ── Distribution Detail Modal ───────────────────── */}
      <Modal
        isOpen={Boolean(selectedList)}
        onClose={() => setSelected(null)}
        title="Task Distribution"
        size="xl"
      >
        {selectedList && (
          <div className="detail-modal">
            {/* Summary bar */}
            <div className="detail-summary">
              <div className="detail-summary__item">
                <span className="detail-summary__label">File</span>
                <span className="detail-summary__value">{selectedList.fileName}</span>
              </div>
              <div className="detail-summary__item">
                <span className="detail-summary__label">Total Tasks</span>
                <span className="detail-summary__value accent">{selectedList.totalItems}</span>
              </div>
              <div className="detail-summary__item">
                <span className="detail-summary__label">Agents</span>
                <span className="detail-summary__value">{selectedList.distribution?.length}</span>
              </div>
              <div className="detail-summary__item">
                <span className="detail-summary__label">Uploaded</span>
                <span className="detail-summary__value">
                  {new Date(selectedList.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Agent tabs */}
            <div className="detail-tabs">
              {selectedList.distribution?.map((dist, i) => (
                <button
                  key={i}
                  className={`detail-tab ${activeAgent === i ? 'detail-tab--active' : ''}`}
                  onClick={() => setActiveAgent(i)}
                >
                  <span className="detail-tab__avatar">
                    {dist.agent?.name?.[0]?.toUpperCase() || '?'}
                  </span>
                  <span className="detail-tab__name">{dist.agent?.name || 'Unknown'}</span>
                  <span className="detail-tab__count">{dist.items?.length}</span>
                </button>
              ))}
            </div>

            {/* Items table for selected agent */}
            {selectedList.distribution?.[activeAgent] && (
              <div className="detail-items">
                <div className="detail-items__header">
                  <div className="detail-items__agent-info">
                    <div className="detail-items__avatar">
                      {selectedList.distribution[activeAgent].agent?.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div className="detail-items__agent-name">
                        {selectedList.distribution[activeAgent].agent?.name}
                      </div>
                      <div className="detail-items__agent-email">
                        {selectedList.distribution[activeAgent].agent?.email}
                      </div>
                    </div>
                  </div>
                  <Badge variant="accent">
                    {selectedList.distribution[activeAgent].items?.length} tasks
                  </Badge>
                </div>

                <div className="detail-items__table-wrap">
                  <table className="detail-items__table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>First Name</th>
                        <th>Phone</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedList.distribution[activeAgent].items?.map((item, idx) => (
                        <tr key={idx}>
                          <td className="detail-items__num">{idx + 1}</td>
                          <td className="detail-items__name">{item.firstName || '—'}</td>
                          <td className="detail-items__phone">{item.phone || '—'}</td>
                          <td className="detail-items__notes">{item.notes || <span style={{color:'var(--text-muted)'}}>—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ── Delete Confirmation ─────────────────────────── */}
      <Modal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete List"
        size="sm"
      >
        <div className="delete-confirm">
          <div className="delete-confirm__icon"><TrashIcon /></div>
          <p className="delete-confirm__text">
            Delete this list and all its distributed task data? This cannot be undone.
          </p>
          <div className="delete-confirm__actions">
            <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ── Icons ───────────────────────────────────────────── */
function UploadIcon()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>; }
function FileIcon()    { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>; }
function ListIcon()    { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>; }
function EyeIcon()     { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>; }
function TrashIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>; }
function SpinnerIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{animation:'spin 0.8s linear infinite'}}><circle cx="12" cy="12" r="10" strokeOpacity="0.2"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>; }
