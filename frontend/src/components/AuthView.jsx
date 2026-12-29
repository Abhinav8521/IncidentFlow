import React, { useState } from 'react';
import { apiRequest } from '../api/client.js';
import { DEMO_EMAILS } from '../constants/incidents.js';
import { BrandMark } from './Icons.jsx';

export default function AuthView({ notice, onClearNotice, onAuthenticated }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const switchMode = () => {
    setIsRegister((prev) => !prev);
    setError('');
    setSuccess('');
    onClearNotice?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    onClearNotice?.();

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isRegister && trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 8) {
      setError('Password must be at least 8 non-space characters.');
      return;
    }

    setBusy(true);
    try {
      if (isRegister) {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: { name: trimmedName, email: trimmedEmail, password },
          skipAuthHandler: true,
        });
        setIsRegister(false);
        setPassword('');
        setSuccess('Account created successfully. You can now sign in.');
      } else {
        const result = await apiRequest('/auth/login', {
          method: 'POST',
          body: { email: trimmedEmail, password },
          skipAuthHandler: true,
        });
        sessionStorage.setItem('token', result.token);
        onAuthenticated(result.user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form className="panel auth" onSubmit={handleSubmit} noValidate>
        <div className="brand auth-brand">
          <BrandMark />
          <span>IncidentFlow</span>
        </div>
        <p className="auth-subtitle">IT incident &amp; service management</p>
        <h1>{isRegister ? 'Create employee account' : 'Welcome back'}</h1>

        {(error || notice) && (
          <div className="banner banner-error" role="alert">
            {error || notice}
          </div>
        )}
        {success && (
          <div className="banner banner-success" role="status">
            {success}
          </div>
        )}

        {isRegister && (
          <label htmlFor="auth-name">
            Full name
            <input
              id="auth-name"
              name="name"
              autoComplete="name"
              placeholder="e.g. Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
          </label>
        )}

        <label htmlFor="auth-email">
          Email address
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={120}
            required
          />
        </label>

        <label htmlFor="auth-password">
          Password
          <div className="password-field">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder={isRegister ? 'Minimum 8 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>

        <button type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
        </button>

        <button type="button" className="link auth-switch" onClick={switchMode}>
          {isRegister ? 'Already have an account? Sign in' : 'Create employee account'}
        </button>

        {!isRegister && (
          <div className="demo-hint">
            <small>
              Local demo accounts (password from <code>DEMO_PASSWORD</code> in <code>backend/.env</code>):
            </small>
            <div className="demo-chips">
              {DEMO_EMAILS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="demo-chip"
                  onClick={() => {
                    setEmail(account.email);
                    setError('');
                  }}
                >
                  {account.role}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
