import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Droplets, LayoutDashboard, List, BarChart3, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/readings', label: 'My Readings', icon: List },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const nav = (
    <>
      <nav className="space-y-1 px-3" aria-label="Main navigation">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-teal-700 text-white' : 'text-slate-200 hover:bg-white/10'}`}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto px-3 pb-4">
        <p className="px-3 py-2 text-sm text-slate-300">{user?.name}<br /><span className="text-xs text-slate-400">{user?.email}</span></p>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10">
          <LogOut size={18} /> Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[#0f2a3d] py-5 md:flex">
        <div className="flex items-center gap-2 px-5 pb-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white"><Droplets size={20} /></span>
          <span className="text-lg font-bold text-white">Sweety</span>
        </div>
        {nav}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <button className="rounded-lg border p-2" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X size={18} /> : <Menu size={18} />}</button>
          <span className="flex items-center gap-2 font-bold text-[#0f2a3d]"><Droplets className="text-teal-700" size={20} /> Sweety</span>
        </header>
        {open && <div className="flex flex-col bg-[#0f2a3d] py-5 md:hidden">{nav}</div>}
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6"><Outlet /></main>
      </div>
    </div>
  );
}
