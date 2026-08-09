import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { authApi } from '../api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', fullName: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      const data = await authApi.register(form);
      setAuth(data.user, data.accessToken, data.refreshToken);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-navy-900">
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-emerald/15 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/3 left-1/3 w-80 h-80 bg-accent/20 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1.5s' }} />
      </div>

      <div className="relative z-10 w-full max-w-md px-4 animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald to-teal-400 mb-4 shadow-xl shadow-emerald/25">
            <UserPlus size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Create Account</h1>
          <p className="text-gray-500 mt-2">Start tracking your expenses</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Full Name</label>
            <input id="register-name" type="text" value={form.fullName} onChange={(e) => update('fullName', e.target.value)}
              className="input-field w-full" placeholder="Arjun Mehta" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Email</label>
            <input id="register-email" type="email" value={form.email} onChange={(e) => update('email', e.target.value)}
              className="input-field w-full" placeholder="you@example.com" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Password</label>
            <input id="register-password" type="password" value={form.password} onChange={(e) => update('password', e.target.value)}
              className="input-field w-full" placeholder="Min 8 characters" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Phone (optional)</label>
            <input id="register-phone" type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)}
              className="input-field w-full" placeholder="+91 98765 43210" />
          </div>

          <button id="register-submit" type="submit" disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2 !bg-emerald hover:!bg-emerald/80">
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><UserPlus size={18} /> Create Account</>}
          </button>

          <p className="text-center text-sm text-gray-500">
            Already have an account? <Link to="/login" className="text-accent-light hover:text-accent transition-colors">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
