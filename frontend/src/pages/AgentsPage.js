import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { Button, Modal, Input, PageHeader, EmptyState, Badge } from '../components/UI';
import './AgentsPage.css';

/* ── Country codes list ──────────────────────────────── */
const COUNTRY_CODES = [
  { code: '+1',   label: 'US/CA (+1)' },
  { code: '+44',  label: 'UK (+44)' },
  { code: '+91',  label: 'IN (+91)' },
  { code: '+61',  label: 'AU (+61)' },
  { code: '+49',  label: 'DE (+49)' },
  { code: '+33',  label: 'FR (+33)' },
  { code: '+81',  label: 'JP (+81)' },
  { code: '+86',  label: 'CN (+86)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65',  label: 'SG (+65)' },
];

const EMPTY_FORM = {
  name: '', email: '',
  countryCode: '+1', mobileNumber: '',
  password: '', confirmPassword: '',
};

export default function AgentsPage() {
  const [agents, setAgents]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAgent, setEditAgent] = useState(null);  // null = create mode
  const [form, setForm]           = useState(EMPTY_FORM);
  const [errors, setErrors]       = useState({});
  const [saving, setSaving]       = useState(false);
  const [deleteId, setDeleteId]   = useState(null);
  const [deleting, setDeleting]   = useState(false);
  const [search, setSearch]       = useState('');

  /* ── Fetch agents ───────────────────────────────────── */
  const fetchAgents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/agents');
      setAgents(data.agents || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAgents(); }, [fetchAgents]);

  /* ── Open modal ─────────────────────────────────────── */
  const openCreate = () => {
    setEditAgent(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (agent) => {
    setEditAgent(agent);
    setForm({
      name:          agent.name,
      email:         agent.email,
      countryCode:   agent.mobile?.countryCode || '+1',
      mobileNumber:  agent.mobile?.number || '',
      password:      '',
      confirmPassword: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  /* ── Validate form ──────────────────────────────────── */
  const validate = () => {
    const e = {};
    if (!form.name.trim())        e.name = 'Name is required';
    if (!form.email.trim())       e.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Invalid email format';
    if (!form.mobileNumber.trim()) e.mobileNumber = 'Mobile number is required';
    else if (!/^\d{7,15}$/.test(form.mobileNumber)) e.mobileNumber = 'Enter 7–15 digits only';

    if (!editAgent) {
      // Password required for new agents
      if (!form.password)          e.password = 'Password is required';
      else if (form.password.length < 6) e.password = 'At least 6 characters';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    } else if (form.password) {
      // Optional for edit; validate only if provided
      if (form.password.length < 6) e.password = 'At least 6 characters';
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ── Submit form ────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        name:  form.name.trim(),
        email: form.email.trim().toLowerCase(),
        mobile: { countryCode: form.countryCode, number: form.mobileNumber.trim() },
      };
      if (!editAgent || form.password) payload.password = form.password;

      if (editAgent) {
        await api.put(`/agents/${editAgent._id}`, payload);
        toast.success('Agent updated successfully');
      } else {
        await api.post('/agents', payload);
        toast.success('Agent created successfully');
      }

      setModalOpen(false);
      fetchAgents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  /* ── Delete agent ───────────────────────────────────── */
  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/agents/${deleteId}`);
      toast.success('Agent deleted');
      setDeleteId(null);
      fetchAgents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  /* ── Filtered agents ────────────────────────────────── */
  const filtered = agents.filter((a) =>
    !search || a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.email.toLowerCase().includes(search.toLowerCase())
  );

  /* ── Field change helper ────────────────────────────── */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: '' }));
  };

  /* ── Render ─────────────────────────────────────────── */
  return (
    <div className="agents-page">
      <PageHeader
        title="Agents"
        subtitle="Manage your team of agents who receive distributed task lists."
        action={
          <Button onClick={openCreate} icon={<PlusIcon />}>
            Add Agent
          </Button>
        }
      />

      {/* Search */}
      <div className="agents-search">
        <span className="agents-search__icon"><SearchIcon /></span>
        <input
          type="text"
          className="agents-search__input"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="agents-search__clear" onClick={() => setSearch('')}>×</button>
        )}
      </div>

      {/* Table / grid */}
      {loading ? (
        <div className="agents-skeleton">
          {[1,2,3,4].map((n) => (
            <div key={n} className="skeleton" style={{ height: 72, borderRadius: 12 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UsersIcon />}
          title={search ? 'No agents match your search' : 'No agents yet'}
          description={search ? 'Try a different search term.' : 'Click "Add Agent" to create your first agent.'}
          action={!search && <Button onClick={openCreate} icon={<PlusIcon />}>Add Agent</Button>}
        />
      ) : (
        <div className="agents-table-wrap animate-fadeIn">
          <table className="agents-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Email</th>
                <th>Mobile</th>
                <th>Status</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((agent) => (
                <tr key={agent._id} className="agents-table__row">
                  <td>
                    <div className="agent-name-cell">
                      <div className="agent-avatar">
                        {agent.name[0].toUpperCase()}
                      </div>
                      <span className="agent-name">{agent.name}</span>
                    </div>
                  </td>
                  <td className="agent-email">{agent.email}</td>
                  <td className="agent-mobile">
                    {agent.mobile?.countryCode} {agent.mobile?.number}
                  </td>
                  <td>
                    <Badge variant={agent.isActive ? 'success' : 'error'}>
                      {agent.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="agent-date">
                    {new Date(agent.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="agent-actions">
                      <button
                        className="agent-action-btn agent-action-btn--edit"
                        onClick={() => openEdit(agent)}
                        title="Edit agent"
                      >
                        <EditIcon />
                      </button>
                      <button
                        className="agent-action-btn agent-action-btn--delete"
                        onClick={() => setDeleteId(agent._id)}
                        title="Delete agent"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="agents-table__footer">
            Showing {filtered.length} of {agents.length} agent{agents.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      {/* ── Create / Edit Modal ──────────────────────────── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editAgent ? 'Edit Agent' : 'Add New Agent'}
        size="md"
      >
        <form className="agent-form" onSubmit={handleSubmit} noValidate>
          <div className="agent-form__row">
            <Input
              label="Full Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Jane Smith"
              error={errors.name}
              required
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="jane@example.com"
              error={errors.email}
              required
            />
          </div>

          {/* Mobile with country code */}
          <div className="agent-form__field">
            <label className="agent-form__label">
              Mobile Number <span className="agent-form__required">*</span>
            </label>
            <div className="agent-form__mobile">
              <select
                name="countryCode"
                value={form.countryCode}
                onChange={handleChange}
                className="agent-form__select"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              <input
                name="mobileNumber"
                type="tel"
                value={form.mobileNumber}
                onChange={handleChange}
                placeholder="9876543210"
                className={`agent-form__input ${errors.mobileNumber ? 'agent-form__input--error' : ''}`}
              />
            </div>
            {errors.mobileNumber && <span className="agent-form__error">{errors.mobileNumber}</span>}
          </div>

          <div className="agent-form__row">
            <Input
              label={editAgent ? 'New Password (optional)' : 'Password'}
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              error={errors.password}
              hint={editAgent ? 'Leave blank to keep current password' : undefined}
              required={!editAgent}
            />
            <Input
              label="Confirm Password"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              error={errors.confirmPassword}
              required={!editAgent}
            />
          </div>

          <div className="agent-form__actions">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editAgent ? 'Save Changes' : 'Create Agent'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Delete Confirmation Modal ────────────────────── */}
      <Modal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete Agent"
        size="sm"
      >
        <div className="delete-confirm">
          <div className="delete-confirm__icon"><TrashIcon /></div>
          <p className="delete-confirm__text">
            Are you sure you want to delete this agent? This action cannot be undone.
          </p>
          <div className="delete-confirm__actions">
            <Button variant="secondary" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Delete Agent
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ── Icons ───────────────────────────────────────────── */
function PlusIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>; }
function SearchIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>; }
function EditIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>; }
function TrashIcon()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>; }
function UsersIcon()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="7" r="3"/><path d="M21 20c0-3.3-2.7-6-6-6"/></svg>; }
