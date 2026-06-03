import * as React from 'react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, User as UserIcon, Lock, X, AlertOctagon, Mail, Phone } from 'lucide-react';
import { type User } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  mode: 'ADMIN' | 'USER' | null;
  onClose: () => void;
  onLoginSuccess: (userId: string, isAdmin: boolean) => void;
  validateCredentials: (id: string, pass: string, mode: 'ADMIN' | 'USER') => Promise<boolean>;
}

export function LoginModal({ isOpen, mode, onClose, onLoginSuccess, validateCredentials }: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUsername('');
      setPassword('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all credentials.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const uId = username.trim().toUpperCase();
      const isValid = await validateCredentials(uId, password, mode || 'USER');
      if (isValid) {
        onLoginSuccess(uId, mode === 'ADMIN');
        onClose();
      } else {
        setError('Invalid username or password.');
      }
    } catch {
      setError('An error occurred during verification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="login-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          {/* Backdrop wrapper */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            className="relative w-full max-w-md p-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0c0a1a]/90 bg-glass shadow-neon-primary text-white"
          >
            <button
              id="login-modal-close"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex flex-col items-center mb-6 text-center">
              <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br from-[#00d2ff] to-[#9d50bb] shadow-inner mb-3">
                {mode === 'ADMIN' ? <Shield className="text-white" size={24} /> : <UserIcon className="text-white" size={24} />}
              </div>
              <h3 className="font-syncopate text-lg tracking-wider font-bold bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] bg-clip-text text-transparent">
                {mode === 'ADMIN' ? 'Admin Portal' : 'Staff Access'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {mode === 'ADMIN' ? 'Identity Verification Required' : 'Sign in to access your missions'}
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 text-xs"
              >
                <AlertOctagon size={16} className="shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  {mode === 'ADMIN' ? 'Admin Username' : 'Staff Full Name / ID'}
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3.5 text-slate-500" size={16} />
                  <input
                    id="login-user-input"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={mode === 'ADMIN' ? 'BHAVIN' : 'FULL NAME'}
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] text-white placeholder-slate-500 outline-none transition-all uppercase"
                    disabled={loading}
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-slate-500" size={16} />
                  <input
                    id="login-pass-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] text-white placeholder-slate-500 outline-none transition-all"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                id="login-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-2 rounded-xl font-bold uppercase tracking-wider text-sm transition-all bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 text-white shadow-neon-primary"
              >
                {loading ? 'Authenticating...' : 'Enter Console'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface RejectionModalProps {
  isOpen: boolean;
  clientName: string;
  taskTitle: string;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

export function RejectionModal({ isOpen, clientName, taskTitle, onSubmit, onClose }: RejectionModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a constructive reason for rejection.');
      return;
    }
    onSubmit(reason.trim());
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="rejection-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-md p-6 rounded-2xl border border-red-500/20 bg-[#12080a] text-white shadow-neon-danger"
          >
            <button
              id="rejection-modal-close"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex gap-3 items-start mb-4">
              <div className="p-2.5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20">
                <AlertOctagon size={22} className="animate-pulse" />
              </div>
              <div>
                <h3 className="font-syncopate text-sm font-bold tracking-wider text-red-400">
                  FLAG WORK AS INCOMPLETE
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  State clear objectives for {clientName}'s submission.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-white/5 border border-white/5 text-xs text-slate-300 mb-4">
              <div className="font-semibold text-slate-400 uppercase tracking-widest text-[10px]">Active Topic:</div>
              <p className="truncate font-medium mt-0.5">{taskTitle}</p>
            </div>

            {error && (
              <div className="p-2.5 mb-3 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">
                  Correction Directives / Reason
                </label>
                <textarea
                  id="rejection-reason-input"
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="E.g., Missing final computations in the Excel sheet. Please verify row sums and re-submit."
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl focus:border-red-500 focus:ring-1 focus:ring-red-500 text-white placeholder-slate-500 text-xs outline-none transition-all resize-none"
                  autoFocus
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  id="rejection-cancel-btn"
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-lg font-bold text-xs uppercase bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="rejection-submit-btn"
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg font-bold text-xs uppercase bg-red-600 hover:bg-red-500 text-white transition-colors shadow-lg shadow-red-600/20"
                >
                  Raise Rejection
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface EditStaffModalProps {
  isOpen: boolean;
  user: User | null;
  onSubmit: (email: string, phone: string, pass: string) => void;
  onClose: () => void;
}

export function EditStaffModal({ isOpen, user, onSubmit, onClose }: EditStaffModalProps) {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && user) {
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setPassword(user.pass || '');
      setError('');
    }
  }, [isOpen, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !phone.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    onSubmit(email.trim(), phone.trim(), password.trim());
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && user && (
        <div id="edit-staff-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-md p-6 rounded-2xl border border-white/10 bg-[#0c0a1a] text-white shadow-neon-primary"
          >
            <button
              id="edit-staff-modal-close"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex gap-3 items-center mb-5">
              <div className="p-2 bg-[#00d2ff]/10 text-[#00d2ff] rounded-xl border border-[#00d2ff]/20">
                <UserIcon size={20} />
              </div>
              <div>
                <h3 className="font-syncopate text-xs font-bold tracking-wider text-slate-100">
                  EDIT MEMBER CONSOLE
                </h3>
                <p className="text-xs text-[#00d2ff] font-semibold mt-0.5">
                  ID: {user.id}
                </p>
              </div>
            </div>

            {error && (
              <div className="p-2.5 mb-3 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">
                  Email Address
                </label>
                <div id="edit-email-wrapper" className="relative">
                  <Mail className="absolute left-3 top-3 text-slate-500" size={16} />
                  <input
                    id="edit-staff-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] text-white placeholder-slate-500 outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">
                  Phone Number
                </label>
                <div id="edit-phone-wrapper" className="relative">
                  <Phone className="absolute left-3 top-3 text-slate-500" size={16} />
                  <input
                    id="edit-staff-phone-input"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] text-white placeholder-slate-500 outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">
                  Access Password
                </label>
                <div id="edit-password-wrapper" className="relative">
                  <Lock className="absolute left-3 top-3 text-slate-500" size={16} />
                  <input
                    id="edit-staff-pass-input"
                    type="text"
                    value={password}
                    className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] text-white placeholder-slate-500 outline-none text-xs font-mono transition-all"
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  id="edit-cancel-btn"
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-lg font-bold text-xs uppercase bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="edit-submit-btn"
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg font-bold text-xs uppercase bg-[#00d2ff] hover:bg-[#00b0d3] text-[#050505] transition-colors shadow-lg"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
