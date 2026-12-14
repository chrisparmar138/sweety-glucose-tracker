import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplets, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail } from '../utils/validation.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!validateEmail(form.email)) errs.email = 'Please enter a valid email address.';
    if (!form.password) errs.password = 'Please enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true); setServerError('');
    try {
      await login(form);
      navigate('/');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Invalid email or password.');
    } finally { setLoading(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-700 text-white"><Droplets size={24} /></span>
          <span className="text-2xl font-bold text-[#0f2a3d]">Sweety</span>
        </div>
        <form onSubmit={handleSubmit} noValidate className="card p-6 sm:p-8">
          <h1 className="text-xl font-bold text-[#0f2a3d]">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Log in to track your blood glucose readings.</p>
          {serverError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{serverError}</p>}
          <label className="mb-1 mt-5 block text-sm font-medium" htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          {errors.email && <p className="error-text">{errors.email}</p>}
          <label className="mb-1 mt-4 block text-sm font-medium" htmlFor="password">Password</label>
          <div className="relative">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="input pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500 hover:text-slate-800">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p className="error-text">{errors.password}</p>}
          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full">{loading ? 'Logging in…' : 'Log in'}</button>
          <p className="mt-5 text-center text-sm text-slate-600">New to Sweety? <Link to="/register" className="font-semibold text-teal-700 hover:underline">Create an account</Link></p>
          <p className="mt-3 rounded-lg bg-teal-50 px-3 py-2 text-center text-xs text-teal-900">Demo account: demo@sweety.com · Demo@1234</p>
        </form>
      </div>
    </div>
  );
}
