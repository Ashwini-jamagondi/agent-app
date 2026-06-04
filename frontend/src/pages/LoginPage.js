import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm]     = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  /* ── Validation ─────────────────────────────────── */
  const validate = () => {
    const e = {};
    if (!form.email)    e.email    = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'At least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ── Submit ─────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await login(form.email, form.password);
    if (result.success) {
      toast.success('Welcome back!');
      navigate('/dashboard');
    } else {
      toast.error(result.message || 'Login failed');
      setErrors({ auth: result.message });
    }
  };

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '', auth: '' }));
  };

  /* ── Render ─────────────────────────────────────── */
  return (
    <div className="login-page">
      {/* Decorative background */}
      <div className="login-page__bg">
        <div className="login-page__orb login-page__orb--1" />
        <div className="login-page__orb login-page__orb--2" />
        <div className="login-page__grid" />
      </div>

      <div className="login-card animate-fadeUp">
        {/* Logo */}
        <div className="login-card__brand">
          <div className="login-card__logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4"/>
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
            </svg>
          </div>
          <span className="login-card__brand-name">AgentHub</span>
        </div>

        <h1 className="login-card__title">Welcome back</h1>
        <p className="login-card__subtitle">Sign in to your admin dashboard</p>

        {/* Default credentials hint */}
        <div className="login-card__hint">
          <span className="login-card__hint-label">Default credentials</span>
          <code>admin@example.com / admin123</code>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {errors.auth && (
            <div className="login-form__alert">{errors.auth}</div>
          )}

          <div className="login-form__field">
            <label className="login-form__label">Email address</label>
            <div className="login-form__input-wrap">
              <span className="login-form__input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="m2 7 10 8 10-8"/>
                </svg>
              </span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="admin@example.com"
                className={`login-form__input ${errors.email ? 'login-form__input--error' : ''}`}
                autoComplete="email"
              />
            </div>
            {errors.email && <span className="login-form__error">{errors.email}</span>}
          </div>

          <div className="login-form__field">
            <label className="login-form__label">Password</label>
            <div className="login-form__input-wrap">
              <span className="login-form__input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </span>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className={`login-form__input ${errors.password ? 'login-form__input--error' : ''}`}
                autoComplete="current-password"
              />
            </div>
            {errors.password && <span className="login-form__error">{errors.password}</span>}
          </div>

          <button
            type="submit"
            className="login-form__submit"
            disabled={loading}
          >
            {loading ? (
              <span className="login-form__spinner" />
            ) : (
              <>
                Sign In
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12"/>
                  <polyline points="12 5 19 12 12 19"/>
                </svg>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
