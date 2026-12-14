import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplets, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail } from '../utils/validation.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Please enter your full name.';
    if (!validateEmail(form.email)) errs.email = 'Please enter a valid email address.';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (form.confirmPassword !== form.password) errs.confirmPassword = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true); setServerError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setServerError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  }

  const field = (label, id, props) => (
    <>
      <label className="mb-1 mt-4 block text-sm font-medium" htmlFor={id}>{label}</label>
      <input id={id} className="input" value={form[id]} onChange={(e) => setForm({ ...form, [id]: e.target.value })} {...props} />
      {errors[id] && <p className="error-text">{errors[id]}</p>}
    </>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-700 text-white"><Droplets size={24} /></span>
          <span className="text-2xl font-bold text-[#0f2a3d]">Sweety</span>
        </div>
        <form onSubmit={handleSubmit} noValidate className="card p-6 sm:p-8">
          <h1 className="text-xl font-bold text-[#0f2a3d]">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">Start recording and reviewing your daily glucose readings.</p>
          {serverError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{serverError}</p>}
          {field('Full name', 'name', { type: 'text', autoComplete: 'name', placeholder: 'Your full name' })}
          {field('Email address', 'email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
          <label className="mb-1 mt-4 block text-sm font-medium" htmlFor="password">Password</label>
          <div className="relative">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className="input pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500"><Eye size={18} /></button>
          </div>
          {errors.password && <p className="error-text">{errors.password}</p>}
          {field('Confirm password', 'confirmPassword', { type: showPassword ? 'text' : 'password', autoComplete: 'new-password' })}
          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full">{loading ? 'Creating account…' : 'Create account'}</button>
          <p className="mt-5 text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-semibold text-teal-700 hover:underline">Log in</Link></p>
        </form>
      </div>
    </div>
  );
}
