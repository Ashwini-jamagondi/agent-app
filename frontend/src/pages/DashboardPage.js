import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ agents: 0, lists: 0, totalTasks: 0 });
  const [recentLists, setRecentLists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [agentsRes, listsRes] = await Promise.all([
          api.get('/agents'),
          api.get('/lists'),
        ]);
        const lists = listsRes.data.lists || [];
        const totalTasks = lists.reduce((sum, l) => sum + (l.totalItems || 0), 0);
        setStats({
          agents: agentsRes.data.count || 0,
          lists:  lists.length,
          totalTasks,
        });
        setRecentLists(lists.slice(0, 5));
      } catch (_) {}
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const STAT_CARDS = [
    {
      label: 'Total Agents',
      value: stats.agents,
      icon: <UsersIcon />,
      color: 'amber',
      link: '/agents',
      linkLabel: 'Manage agents',
    },
    {
      label: 'Lists Uploaded',
      value: stats.lists,
      icon: <ListIcon />,
      color: 'blue',
      link: '/lists',
      linkLabel: 'View lists',
    },
    {
      label: 'Tasks Distributed',
      value: stats.totalTasks,
      icon: <TaskIcon />,
      color: 'green',
      link: '/lists',
      linkLabel: 'See details',
    },
  ];

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">
            Good {getGreeting()}, <span>{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="dashboard__subtitle">
            Here's an overview of your AgentHub workspace.
          </p>
        </div>
        <div className="dashboard__date">
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long', month: 'long', day: 'numeric',
          })}
        </div>
      </div>

      {/* Stat cards */}
      <div className="dashboard__stats">
        {STAT_CARDS.map((s, i) => (
          <div
            key={s.label}
            className={`stat-card stat-card--${s.color} animate-fadeUp`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="stat-card__icon">{s.icon}</div>
            <div className="stat-card__body">
              <span className="stat-card__value">
                {loading ? <span className="skeleton" style={{ width: 40, height: 32, display: 'inline-block' }} /> : s.value}
              </span>
              <span className="stat-card__label">{s.label}</span>
            </div>
            <Link to={s.link} className="stat-card__link">
              {s.linkLabel} →
            </Link>
          </div>
        ))}
      </div>

      {/* Recent uploads */}
      <div className="dashboard__section animate-fadeUp" style={{ animationDelay: '240ms' }}>
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">Recent List Uploads</h2>
          <Link to="/lists" className="dashboard__section-link">View all</Link>
        </div>

        {loading ? (
          <div className="dashboard__skeleton-list">
            {[1,2,3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 56, borderRadius: 10 }} />
            ))}
          </div>
        ) : recentLists.length === 0 ? (
          <div className="dashboard__empty">
            <UploadIcon />
            <p>No lists uploaded yet. <Link to="/lists">Upload your first CSV</Link></p>
          </div>
        ) : (
          <div className="recent-list">
            {recentLists.map((list) => (
              <div className="recent-item" key={list._id}>
                <div className="recent-item__icon"><FileIcon /></div>
                <div className="recent-item__info">
                  <span className="recent-item__name">{list.fileName}</span>
                  <span className="recent-item__meta">
                    {list.totalItems} tasks · {list.distribution?.length} agents
                  </span>
                </div>
                <span className="recent-item__date">
                  {new Date(list.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="dashboard__section animate-fadeUp" style={{ animationDelay: '300ms' }}>
        <h2 className="dashboard__section-title" style={{ marginBottom: 16 }}>Quick Actions</h2>
        <div className="quick-actions">
          <Link to="/agents" className="quick-action quick-action--agents">
            <div className="quick-action__icon"><UsersIcon /></div>
            <div>
              <div className="quick-action__title">Add Agent</div>
              <div className="quick-action__desc">Create a new agent account</div>
            </div>
          </Link>
          <Link to="/lists" className="quick-action quick-action--upload">
            <div className="quick-action__icon"><UploadIcon /></div>
            <div>
              <div className="quick-action__title">Upload CSV</div>
              <div className="quick-action__desc">Distribute tasks to agents</div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function UsersIcon()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="7" r="3"/><path d="M21 20c0-3.3-2.7-6-6-6"/></svg>; }
function ListIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>; }
function TaskIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>; }
function FileIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>; }
function UploadIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>; }
