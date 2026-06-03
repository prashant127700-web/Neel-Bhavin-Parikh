import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield, User as UserIcon, LogOut, Plus, Search,
  FileSpreadsheet, FileUp, CheckCircle2,
  AlertCircle, ChevronRight, Sparkles, X,
  Trash2, Edit, AlertOctagon, Flame, FileText, UserPlus
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { db } from './db';
import { type User, type Task } from './types';
import { LoginModal, RejectionModal, EditStaffModal } from './components/Modals';

function CALogo({ size = 32, style, className }: { size?: number; style?: React.CSSProperties; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={style}
      className={className}
    >
      {/* Premium Circular Frame for Chartered Accountant validation */}
      <circle cx="32" cy="32" r="30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" opacity="0.6" />
      
      {/* CA Monogram Letter curves with high precision */}
      <path 
        d="M 28 22 C 19 22, 17 30, 17 32 C 17 34, 19 42, 28 42" 
        stroke="currentColor" 
        strokeWidth="4.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      <path 
        d="M 35 42 L 42 22 L 49 42" 
        stroke="currentColor" 
        strokeWidth="4.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      <path 
        d="M 37.5 35 L 46.5 35" 
        stroke="currentColor" 
        strokeWidth="3.5" 
        strokeLinecap="round" 
      />
      {/* Golden/Green seal tick showing audited accuracy */}
      <path
        d="M 22 34 L 27 39 L 45 18"
        stroke="#2ecc71"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  // Views and User Auth
  const [activeView, setActiveView] = useState<'HOME' | 'REGFIRM' | 'ADMIN' | 'USER'>('HOME');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Modal / Dialogue States
  const [loginModalMode, setLoginModalMode] = useState<'ADMIN' | 'USER' | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [rejectionTargetTask, setRejectionTargetTask] = useState<Task | null>(null);
  const [editStaffUser, setEditStaffUser] = useState<User | null>(null);

  // Db State cache for reactive renders
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Search and deployment inputs
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [deployStaffId, setDeployStaffId] = useState('');
  const [deployClientName, setDeployClientName] = useState('');
  const [deployTaskDesc, setDeployTaskDesc] = useState('');
  const [deployIsUrgent, setDeployIsUrgent] = useState(false);

  // User input file reference
  const [selectedFileForUpload, setSelectedFileForUpload] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Custom Toast notifications
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Registration input fields
  const [regId, setRegId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPass, setRegPass] = useState('');

  // Auto reload db data on state updates
  const reloadDbState = async () => {
    try {
      const uCurrent = await db.users.toArray();
      const tCurrent = await db.tasks.toArray();
      setUsers(uCurrent);
      setTasks(tCurrent);
    } catch (e) {
      console.error("Dexie retrieval failed", e);
    }
  };

  // Trigger load on start
  useEffect(() => {
    reloadDbState();
  }, []);

  // Soft toast auto timeout
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ type, message });
  };

  // Validate Credentials logic (Called by LoginModal)
  const validateCredentials = async (id: string, pass: string, mode: 'ADMIN' | 'USER'): Promise<boolean> => {
    if (mode === 'ADMIN') {
      return id === 'BHAVIN' && pass === 'BHAVIN';
    } else {
      const targetUser = await db.users.get(id);
      return !!(targetUser && targetUser.pass === pass);
    }
  };

  const handleLoginSuccess = async (uId: string, isLoggedAdmin: boolean) => {
    if (isLoggedAdmin) {
      setIsAdmin(true);
      setCurrentUser(null);
      setActiveView('ADMIN');
      showToast('Admin Console Verified successfully', 'success');
    } else {
      const user = await db.users.get(uId);
      if (user) {
        setIsAdmin(false);
        setCurrentUser(user);
        setActiveView('USER');
        setSelectedFileForUpload(null);
        showToast(`Staff Hub accessible for ${user.id}`, 'success');
      }
    }
  };

  // Deployment action
  const handleDeployWork = async () => {
    if (!deployStaffId) {
      showToast('Please select a Staff Member to assign work.', 'error');
      return;
    }
    if (!deployClientName.trim()) {
      showToast('Please specify the Client Name.', 'error');
      return;
    }
    if (!deployTaskDesc.trim()) {
      showToast('Please specify the Task Objective (Topic).', 'error');
      return;
    }

    try {
      await db.tasks.add({
        staff_id: deployStaffId,
        client_name: deployClientName.trim().toUpperCase(),
        task_desc: deployTaskDesc.trim(),
        status: 'NOT SEEN',
        file: null,
        is_urgent: deployIsUrgent,
        timestamp: Date.now(),
        reject_count: 0,
        rejection_reason: '',
        rejection_history: []
      });

      // Clear fields
      setDeployClientName('');
      setDeployTaskDesc('');
      setDeployIsUrgent(false);
      showToast('Task deployed successfully!', 'success');
      reloadDbState();
    } catch {
      showToast('Failed to deploy task. Please try again.', 'error');
    }
  };

  // Double down on state manipulation (Approve / Reject reasons)
  const handleModifyTaskStatus = async (autoId: number, status: Task['status'], rejectionReason?: string) => {
    const originalTask = await db.tasks.get(autoId);
    if (!originalTask) return;

    const updates: Partial<Task> = { status };

    if (status === 'REJECTED' && rejectionReason) {
      updates.rejection_reason = rejectionReason;
      updates.reject_count = (originalTask.reject_count || 0) + 1;
      const updatedHistory = [...(originalTask.rejection_history || [])];
      updatedHistory.push(rejectionReason);
      updates.rejection_history = updatedHistory;
      showToast(`Task assigned back for correction: "${rejectionReason}"`, 'info');
    } else if (status === 'COMPLETED') {
      showToast(`Task for client ${originalTask.client_name} marked as COMPLETE`, 'success');
    }

    await db.tasks.update(autoId, updates);
    reloadDbState();
  };

  // Del task completely
  const handleDeleteTask = async (autoId: number) => {
    if (confirm('Permanently delete this task from logs?')) {
      await db.tasks.delete(autoId);
      showToast('Task removed from records.', 'info');
      reloadDbState();
    }
  };

  // Staff registration
  const handleRegisterStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = regId.trim().toUpperCase();

    if (!id) {
      showToast('Full Name ID is required.', 'error');
      return;
    }
    if (!regEmail.trim()) {
      showToast('Email address is required.', 'error');
      return;
    }
    if (!regPhone.trim()) {
      showToast('Phone number is required.', 'error');
      return;
    }
    if (!regPass.trim()) {
      showToast('A secure access password is required.', 'error');
      return;
    }

    try {
      const existing = await db.users.get(id);
      if (existing) {
        showToast('A staff member with this ID/Name already exists.', 'error');
        return;
      }

      await db.users.put({
        id,
        email: regEmail.trim(),
        phone: regPhone.trim(),
        pass: regPass.trim()
      });

      showToast(`Successfully added ${id} to firm database.`, 'success');

      // Reset
      setRegId('');
      setRegEmail('');
      setRegPhone('');
      setRegPass('');
      setActiveView('HOME');
      reloadDbState();
    } catch {
      showToast('Could not register member.', 'error');
    }
  };

  // Edit staff details save
  const handleSaveStaffEdit = async (email: string, phone: string, pass: string) => {
    if (!editStaffUser) return;
    try {
      await db.users.update(editStaffUser.id, { email, phone, pass });
      showToast(`Updated profiles for ${editStaffUser.id}`, 'success');
      setEditStaffUser(null);
      reloadDbState();
    } catch {
      showToast('Failed to update staff records.', 'error');
    }
  };

  const handleDeleteStaff = async (id: string) => {
    if (confirm(`Remove ${id} from your firm and active workspace?`)) {
      await db.users.delete(id);
      showToast(`${id} has been completely removed.`, 'info');
      reloadDbState();
    }
  };

  // Trigger file download helper securely bypassing iframe restrictions
  const downloadAttachedFile = (file: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloading: ${file.name}`, 'info');
  };

  // Upload/Submit task
  const handleUploadTaskFile = async (taskId: number) => {
    if (!selectedFileForUpload) {
      showToast('Please select or drag-and-drop a file before submitting.', 'error');
      return;
    }

    try {
      await db.tasks.update(taskId, {
        file: selectedFileForUpload,
        status: 'SUBMITTED'
      });
      showToast('Work compiled and submitted to Administrator.', 'success');
      setSelectedFileForUpload(null);
      reloadDbState();
    } catch {
      showToast('Submission error. Please retry.', 'error');
    }
  };

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFileForUpload(e.dataTransfer.files[0]);
    }
  };

  // Handle excel export (Full Admin)
  const handleExportAdminToExcel = () => {
    const q = adminSearchQuery.toUpperCase().trim();
    let filteredTasks = [...tasks];
    if (q) {
      filteredTasks = filteredTasks.filter(t => t.staff_id.includes(q));
    }

    const data = filteredTasks.map(t => ({
      "Staff Member": t.staff_id,
      "Client": t.client_name,
      "Task Objective": t.task_desc,
      "Priority": t.is_urgent ? "URGENT" : "STANDARD",
      "Current Status": t.status === 'SUBMITTED' ? "SUBMITTED FOR APPROVAL" : t.status,
      "Rejections Count": t.reject_count || 0,
      "Last Rejection Logic": t.rejection_reason || "N/A",
      "Complete Rejection History": (t.rejection_history && t.rejection_history.length > 0)
        ? t.rejection_history.join(" | ")
        : (t.rejection_reason || "None"),
      "Created Date": new Date(t.timestamp).toLocaleString(),
      "Deliverable Asset": t.file ? t.file.name : "None"
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Firm Ledger");
    XLSX.writeFile(wb, `Bhavin_Co_Work_Report.xlsx`);
    showToast('Admin Excel ledger compiled and downloaded', 'success');
  };

  // Handle user-specific Excel download
  const handleExportUserToExcel = () => {
    if (!currentUser) return;
    const userTasks = tasks
      .filter(t => t.staff_id === currentUser.id)
      .sort((a, b) => b.timestamp - a.timestamp);

    const data = userTasks.map(t => ({
      "My Staff ID": t.staff_id,
      "Client Partner": t.client_name,
      "Mission Scope": t.task_desc,
      "Priority Level": t.is_urgent ? "YES" : "NO",
      "Status Indicator": t.status === 'SUBMITTED' ? "COMPLETED & SUBMITTED" : t.status,
      "Corrections Counter": t.reject_count || 0,
      "Latest Critique": t.rejection_reason || "N/A",
      "Full Critique Logs": (t.rejection_history && t.rejection_history.length > 0)
        ? t.rejection_history.join(" | ")
        : (t.rejection_reason || "None"),
      "Date Assigned": new Date(t.timestamp).toLocaleString(),
      "Attached File Asset": t.file ? t.file.name : "None"
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "My Performance Ledger");
    XLSX.writeFile(wb, `${currentUser.id}_Work_Ledger.xlsx`);
    showToast('Personal performance history logs downloaded', 'success');
  };

  // Logout reset
  const handleLogout = () => {
    setCurrentUser(null);
    setIsAdmin(false);
    setActiveView('HOME');
    showToast('Logged out securely', 'info');
  };

  // Filter Tasks based on admin search
  const filteredTasks = tasks.filter(t => {
    const q = adminSearchQuery.toUpperCase().trim();
    if (!q) return true;
    return t.staff_id.toUpperCase().includes(q) || t.client_name.toUpperCase().includes(q);
  });

  // Task queue partitioning logic
  const freshWorkingTasks = filteredTasks.filter(t => t.reject_count === 0 && t.status !== 'COMPLETED');
  const rejectedCorrectionTasks = filteredTasks.filter(t => t.reject_count > 0 && t.status !== 'COMPLETED');
  const successfullyCompletedTasks = filteredTasks.filter(t => t.status === 'COMPLETED');

  // Staff member task partition (For current user)
  const myPendingQueue = tasks
    .filter(t => t.staff_id === (currentUser?.id || '') && ['NOT SEEN', 'IN PROGRESS', 'REJECTED'].includes(t.status))
    .sort((a, b) => {
      // Urgent assignments sorted to the extreme top
      if (a.is_urgent !== b.is_urgent) {
        return b.is_urgent ? 1 : -1;
      }
      // Rejections / Incompletes get critical next precedence
      if (a.status !== b.status) {
        return a.status === 'REJECTED' ? -1 : 1;
      }
      // Chronological progression next
      return a.timestamp - b.timestamp;
    });

  // Automatically update active task state on visual load
  const activeTaskInProgress = myPendingQueue[0];
  useEffect(() => {
    if (activeTaskInProgress && activeTaskInProgress.status === 'NOT SEEN') {
      db.tasks.update(activeTaskInProgress.autoId!, { status: 'IN PROGRESS' }).then(() => {
        reloadDbState();
      });
    }
  }, [activeTaskInProgress]);

  return (
    <div className="min-h-screen bg-cyber-gradient text-white flex flex-col font-sans selection:bg-[#00d2ff]/30 selection:text-[#00d2ff]">
      {/* Toast Notification Widget */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-xl ${
              toast.type === 'error'
                ? 'bg-red-950/95 border-red-500/30 text-red-200'
                : toast.type === 'info'
                ? 'bg-blue-950/95 border-blue-500/30 text-blue-200'
                : 'bg-emerald-950/95 border-emerald-500/30 text-emerald-200'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertOctagon className="text-red-400 shrink-0 animate-bounce" size={20} />
            ) : toast.type === 'info' ? (
              <AlertCircle className="text-blue-400 shrink-0" size={20} />
            ) : (
              <CheckCircle2 className="text-emerald-400 shrink-0" size={20} />
            )}
            <p className="text-sm font-semibold tracking-wide">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* High-fidelity Glass Header */}
      <header className="sticky top-0 z-40 bg-[#050505]/65 backdrop-blur-md border-b border-white/5 py-4 px-6 flex justify-between items-center transition-all">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveView('HOME')}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] flex items-center justify-center shadow-lg shadow-cyan-500/15">
            <CALogo size={18} className="text-white animate-pulse" />
          </div>
          <div>
            <span className="font-syncopate font-bold text-sm tracking-wider bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] bg-clip-text text-transparent">
              Bhavin & Co.
            </span>
            <span className="hidden sm:inline-block text-[10px] text-slate-500 font-mono tracking-widest uppercase ml-3 border-l border-white/15 pl-3">
              Command Center
            </span>
          </div>
        </div>

        {activeView !== 'HOME' && activeView !== 'REGFIRM' && (
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-xs">
              <div className={`w-2 h-2 rounded-full ${isAdmin ? 'bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 'bg-[#00d2ff] shadow-[0_0_8px_rgba(0,210,255,0.5)]'}`} />
              <span className="font-mono text-slate-400 uppercase tracking-widest text-[9px]">
                {isAdmin ? 'ADMIN ROUTE' : `SESSION: ${currentUser?.id}`}
              </span>
            </div>
            <button
              id="logout-header-btn"
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-300 text-xs font-bold transition-all"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <AnimatePresence mode="wait">
          {/* VIEW: HOME */}
          {activeView === 'HOME' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="min-h-[70vh] flex flex-col justify-center items-center py-12"
            >
              <div className="text-center max-w-xl mx-auto space-y-6">
                <div id="brand-emblem" className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-[#00d2ff] to-[#9d50bb] flex items-center justify-center p-[2px] shadow-2xl shadow-cyan-500/10">
                  <div className="w-full h-full bg-[#050505] rounded-[22px] flex items-center justify-center">
                    {/* SVG background-color as per CSS 1 selector: background-color: #c13333 */}
                    <CALogo size={38} style={{ backgroundColor: '#c13333' }} className="text-white rounded-full p-1" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h1 className="font-syncopate text-2xl sm:text-4xl font-extrabold tracking-widest leading-none bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] bg-clip-text text-transparent">
                    BHAVIN & CO.
                  </h1>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto pt-4">
                  <button
                    id="admin-login-trigger"
                    onClick={() => {
                      setLoginModalMode('ADMIN');
                      setIsLoginModalOpen(true);
                    }}
                    className="group relative flex items-center justify-center gap-3 py-4 px-6 rounded-2xl bg-gradient-to-tr from-[#9d50bb] to-[#00d2ff] text-white font-bold uppercase tracking-wider text-xs transition-all hover:scale-[1.03] shadow-lg shadow-purple-500/10"
                  >
                    <Shield size={16} />
                    <span>Admin Gate</span>
                  </button>

                  <button
                    id="staff-login-trigger"
                    onClick={() => {
                      setLoginModalMode('USER');
                      setIsLoginModalOpen(true);
                    }}
                    className="flex items-center justify-center gap-3 py-4 px-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold uppercase tracking-wider text-xs transition-all hover:scale-[1.03]"
                  >
                    <UserIcon size={16} className="text-[#00d2ff]" />
                    <span>Staff Console</span>
                  </button>
                </div>

                <div className="pt-6 border-t border-white/5 max-w-xs mx-auto">
                  <button
                    id="add-staff-trigger"
                    onClick={() => setActiveView('REGFIRM')}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-[#00d2ff] transition-all tracking-wider uppercase"
                  >
                    <UserPlus size={14} />
                    <span>Add New Staff Register</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* VIEW: REGFIRM */}
          {activeView === 'REGFIRM' && (
            <motion.div
              key="view-regfirm"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-md mx-auto py-10"
            >
              <div className="mb-6">
                <h2 className="font-syncopate text-sm font-bold tracking-widest text-[#00d2ff] mb-1">
                  SECURE STAFF REGISTRY
                </h2>
                <p className="text-xs text-slate-400">
                  Register a secure internal workflow identity.
                </p>
              </div>

              <div className="bg-glass rounded-2xl border border-white/10 p-6 shadow-neon-primary bg-[#0c0a1a]/40">
                <form onSubmit={handleRegisterStaff} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Full Name ID (Case insensitive, converted to UPPERCASE)
                    </label>
                    <input
                      id="reg-name-input"
                      type="text"
                      required
                      value={regId}
                      onChange={(e) => setRegId(e.target.value)}
                      placeholder="E.g., ARJUN SHARMA"
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] outline-none text-xs transition-all uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Email Address
                    </label>
                    <input
                      id="reg-email-input"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="arjun@bhavinco.com"
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] outline-none text-xs transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Phone Number
                    </label>
                    <input
                      id="reg-phone-input"
                      type="text"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] outline-none text-xs transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Access Password
                    </label>
                    <input
                      id="reg-pass-input"
                      type="password"
                      required
                      value={regPass}
                      onChange={(e) => setRegPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] outline-none text-xs transition-all"
                    />
                  </div>

                  <div className="flex gap-3 pt-3">
                    <button
                      id="reg-cancel-btn"
                      type="button"
                      onClick={() => setActiveView('HOME')}
                      className="flex-1 py-3 rounded-xl font-bold uppercase text-xs tracking-wider border border-white/10 hover:bg-white/5 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      id="reg-submit-btn"
                      type="submit"
                      className="flex-1 py-3 rounded-xl font-bold uppercase text-xs tracking-wider bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] text-white transition-all shadow-md hover:scale-[1.02]"
                    >
                      Add To Firm
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* VIEW: ADMIN PANEL */}
          {activeView === 'ADMIN' && (
            <motion.div
              key="view-admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8 py-4 animate-fade-in"
            >
              {/* Header block controls */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
                <div className="lg:col-span-2 relative">
                  <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
                  <input
                    id="admin-search-input"
                    type="text"
                    value={adminSearchQuery}
                    onChange={(e) => setAdminSearchQuery(e.target.value)}
                    placeholder="?? SEARCH BY STAFF OR CLIENT NAME..."
                    className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl focus:border-[#00d2ff] focus:ring-1 focus:ring-[#00d2ff] text-slate-100 placeholder-slate-400 font-bold text-xs tracking-widest outline-none transition-all uppercase"
                  />
                </div>
                <button
                  id="admin-export-excel-btn"
                  onClick={handleExportAdminToExcel}
                  className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-emerald-600/10 hover:scale-[1.01]"
                >
                  <FileSpreadsheet size={16} />
                  <span>Download Ledger Excel Report</span>
                </button>
              </div>

              {/* Task deployment console */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Deployment details block */}
                <div className="md:col-span-2 bg-glass rounded-2xl border border-white/10 p-5 space-y-4">
                  <h4 className="font-syncopate text-xs font-bold tracking-widest text-[#00d2ff] flex items-center gap-2 border-b border-white/5 pb-2.5">
                    <Plus size={16} /> Deploy New Mission
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                        Select Staff Member
                      </label>
                      <select
                        id="deploy-staff-select"
                        value={deployStaffId}
                        onChange={(e) => setDeployStaffId(e.target.value)}
                        className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] text-slate-100 text-xs tracking-wider font-semibold outline-none transition-all select-element"
                      >
                        <option value="" disabled className="text-slate-600 bg-[#0c0a1a]">-- Choose Staff --</option>
                        {users.map(u => (
                          <option key={u.id} value={u.id} className="bg-[#0c0a1a] text-white">
                            {u.id}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                        Client Partner
                      </label>
                      <input
                        id="deploy-client-input"
                        type="text"
                        value={deployClientName}
                        onChange={(e) => setDeployClientName(e.target.value)}
                        placeholder="CLIENT NAME"
                        className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] text-xs outline-none uppercase font-semibold transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                      Task directives (Scope of Work / Topic)
                    </label>
                    <textarea
                      id="deploy-topic-input"
                      rows={2}
                      value={deployTaskDesc}
                      onChange={(e) => setDeployTaskDesc(e.target.value)}
                      placeholder="Detail task requirements, deadlines or guidelines..."
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:border-[#00d2ff] text-xs outline-none transition-all resize-none"
                    />
                  </div>
                </div>

                {/* Priority toggle and Trigger Deploy */}
                <div className="bg-glass rounded-2xl border border-white/10 p-5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <h4 className="font-syncopate text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
                      Task Priority Guard
                    </h4>
                    <button
                      id="deploy-urgent-toggle"
                      onClick={() => setDeployIsUrgent(!deployIsUrgent)}
                      className={`w-full py-4 rounded-xl font-bold uppercase text-xs tracking-widest border transition-all ${
                        deployIsUrgent
                          ? 'bg-red-500/20 text-red-400 border-red-500 shadow-neon-danger'
                          : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {deployIsUrgent ? (
                        <span className="flex items-center justify-center gap-2">
                          <Flame size={14} className="animate-bounce" />
                          <span className="animate-blink">CRITICAL URGENT FLAG</span>
                        </span>
                      ) : (
                        <span>Standard Queue Priority</span>
                      )}
                    </button>
                  </div>

                  <button
                    id="deploy-submit-btn"
                    onClick={handleDeployWork}
                    className="w-full py-3.5 mt-4 rounded-xl bg-gradient-to-r from-[#00d2ff] to-[#9d50bb] text-white font-bold text-xs uppercase tracking-widest transition-all hover:scale-[1.02] shadow-neon-primary"
                  >
                    Deploy Workflow
                  </button>
                </div>
              </div>

              {/* QUEUE 1: Working / Submitted Fresh Queue */}
              <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden shadow-sm">
                <div className="px-5 py-4 bg-white/[0.01] border-b border-white/5 flex justify-between items-center">
                  <h4 className="font-syncopate text-xs font-bold tracking-wider text-slate-200">
                    1. Working / Submitted Queue (Fresh Work)
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-[#00d2ff] text-[10px] uppercase font-mono font-bold border border-blue-500/20">
                    {freshWorkingTasks.length} Assigned
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        <th className="py-3.5 px-5">Staff Member</th>
                        <th className="py-3.5 px-5">Client</th>
                        <th className="py-3.5 px-5">Workflow directives</th>
                        <th className="py-3.5 px-5">Priority</th>
                        <th className="py-3.5 px-5">Current Status</th>
                        <th className="py-3.5 px-5">Artifact file</th>
                        <th className="py-3.5 px-5 text-right">Verification action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {freshWorkingTasks.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                            No fresh assignments active in the standard queue.
                          </td>
                        </tr>
                      ) : (
                        freshWorkingTasks.map(t => (
                          <tr key={t.autoId} className="hover:bg-white/[0.01] text-xs transition-colors">
                            <td className="py-3.5 px-5 font-bold text-teal-400">{t.staff_id}</td>
                            <td className="py-3.5 px-5 font-bold tracking-wide text-white">{t.client_name}</td>
                            <td className="py-3.5 px-5 text-slate-300 max-w-xs truncate" title={t.task_desc}>
                              {t.task_desc}
                            </td>
                            <td className="py-3.5 px-5">
                              {t.is_urgent ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px] font-bold tracking-wide border border-red-500/20">
                                  <Flame size={10} /> URGENT
                                </span>
                              ) : (
                                <span className="text-slate-500">STANDARD</span>
                              )}
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`inline-block font-bold text-[10px] px-2 py-0.5 rounded ${
                                t.status === 'SUBMITTED' ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20' :
                                t.status === 'IN PROGRESS' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' :
                                'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                              }`}>
                                {t.status === 'SUBMITTED' ? 'SUBMITTED WORK' : t.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              {t.file ? (
                                <button
                                  onClick={() => downloadAttachedFile(t.file!)}
                                  className="flex items-center gap-1.5 p-1 rounded hover:bg-white/10 text-[#00d2ff] bg-cyan-500/5 border border-cyan-500/10 transition-all font-semibold"
                                >
                                  <FileText size={12} />
                                  <span className="max-w-[70px] truncate" title={t.file.name}>{t.file.name}</span>
                                </button>
                              ) : (
                                <span className="text-slate-600 font-mono text-[10px]">Pending Upload</span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right space-x-2">
                              {t.status === 'SUBMITTED' ? (
                                <>
                                  <button
                                    onClick={() => handleModifyTaskStatus(t.autoId!, 'COMPLETED')}
                                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] uppercase tracking-wide transition-colors"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => setRejectionTargetTask(t)}
                                    className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] uppercase tracking-wide transition-colors"
                                  >
                                    Incomplete
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">User compiling files</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* QUEUE 2: Incomplete / Rejected Resubmission Queue */}
              <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden shadow-sm">
                <div className="px-5 py-4 bg-white/[0.01] border-b border-white/5 flex justify-between items-center">
                  <h4 className="font-syncopate text-xs font-bold tracking-wider text-red-400">
                    2. Incomplete / Rejected (Resubmissions Queue)
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 text-[10px] uppercase font-mono font-bold border border-red-500/20">
                    {rejectedCorrectionTasks.length} Flags raised
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        <th className="py-3.5 px-5">Staff Member</th>
                        <th className="py-3.5 px-5">Client</th>
                        <th className="py-3.5 px-5">Topic directives</th>
                        <th className="py-3.5 px-5 text-center">Flags Raised</th>
                        <th className="py-3.5 px-5">Active Critique Reason</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5">Artifact file</th>
                        <th className="py-3.5 px-5 text-right">Verification action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {rejectedCorrectionTasks.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                            Zero tasks in correction state. All systems operational.
                          </td>
                        </tr>
                      ) : (
                        rejectedCorrectionTasks.map(t => (
                          <tr key={t.autoId} className="hover:bg-white/[0.01] text-xs transition-colors">
                            <td className="py-3.5 px-5 font-bold text-teal-400">{t.staff_id}</td>
                            <td className="py-3.5 px-5 font-bold tracking-wide text-white">{t.client_name}</td>
                            <td className="py-3.5 px-5 text-slate-300 max-w-xs truncate" title={t.task_desc}>
                              {t.task_desc}
                            </td>
                            <td className="py-3.5 px-5 text-center font-bold text-red-400 text-sm">
                              {t.reject_count}
                            </td>
                            <td className="py-3.5 px-5 text-amber-300 max-w-[200px] truncate" title={t.rejection_reason}>
                              {t.rejection_reason}
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`inline-block font-bold text-[10px] px-1.5 py-0.5 rounded ${
                                t.status === 'SUBMITTED' ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20' :
                                'bg-red-500/10 text-red-300 border border-red-500/20 animate-pulse'
                              }`}>
                                {t.status === 'SUBMITTED' ? 'RESUBMITTED' : 'CORRECTION IN PROGRESS'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              {t.file ? (
                                <button
                                  onClick={() => downloadAttachedFile(t.file!)}
                                  className="flex items-center gap-1.5 p-1 rounded hover:bg-white/10 text-[#00d2ff] bg-cyan-500/5 border border-cyan-500/10 transition-all font-semibold"
                                >
                                  <FileText size={12} />
                                  <span className="max-w-[70px] truncate" title={t.file.name}>{t.file.name}</span>
                                </button>
                              ) : (
                                <span className="text-slate-600 font-mono text-[10px]">Awaiting fix</span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right space-x-2">
                              {t.status === 'SUBMITTED' ? (
                                <>
                                  <button
                                    onClick={() => handleModifyTaskStatus(t.autoId!, 'COMPLETED')}
                                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] uppercase tracking-wide transition-colors"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => setRejectionTargetTask(t)}
                                    className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] uppercase tracking-wide transition-colors"
                                  >
                                    Reject Again
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">User rewriting code</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* QUEUE 3: Successfully Done (Historical Archives) */}
              <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden shadow-sm">
                <div className="px-5 py-4 bg-white/[0.01] border-b border-white/5 flex justify-between items-center">
                  <h4 className="font-syncopate text-xs font-bold tracking-wider text-emerald-400">
                    3. Successfully Done (Verification History Archive)
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] uppercase font-mono font-bold border border-emerald-500/20">
                    {successfullyCompletedTasks.length} Completed
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        <th className="py-3.5 px-5">Staff Member</th>
                        <th className="py-3.5 px-5">Client Name</th>
                        <th className="py-3.5 px-5">Topic directives</th>
                        <th className="py-3.5 px-5">Date approved</th>
                        <th className="py-3.5 px-5 text-center">Correction loops</th>
                        <th className="py-3.5 px-5">Deliverable artifact</th>
                        <th className="py-3.5 px-5 text-right">Adjustment tools</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300">
                      {successfullyCompletedTasks.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                            Archive is empty. Completed works appear here once approved.
                          </td>
                        </tr>
                      ) : (
                        successfullyCompletedTasks.map(t => (
                          <tr key={t.autoId} className="hover:bg-white/[0.01] text-xs transition-colors">
                            <td className="py-3.5 px-5 font-bold text-teal-400">{t.staff_id}</td>
                            <td className="py-3.5 px-5 font-bold text-white">{t.client_name}</td>
                            <td className="py-3.5 px-5 max-w-xs truncate" title={t.task_desc}>
                              {t.task_desc}
                            </td>
                            <td className="py-3.5 px-5 font-mono text-[11px] text-slate-400">
                              {new Date(t.timestamp).toLocaleDateString()}
                            </td>
                            <td className="py-3.5 px-5 text-center font-bold text-slate-400">
                              {t.reject_count || 0}
                            </td>
                            <td className="py-3.5 px-5">
                              {t.file ? (
                                <button
                                  onClick={() => downloadAttachedFile(t.file!)}
                                  className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[#00d2ff] hover:bg-cyan-500/10 font-bold"
                                >
                                  <FileText size={12} />
                                  <span className="max-w-[80px] truncate" title={t.file.name}>{t.file.name}</span>
                                </button>
                              ) : (
                                <span className="text-slate-600 font-mono text-[10px]">None</span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right space-x-2">
                              <button
                                onClick={() => handleModifyTaskStatus(t.autoId!, 'REJECTED')}
                                className="px-2 py-1 rounded bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/20 font-bold text-[9px] uppercase tracking-wide transition-colors"
                              >
                                Mark Incomplete
                              </button>
                              <button
                                onClick={() => handleDeleteTask(t.autoId!)}
                                className="px-2 py-1 rounded bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/20 font-bold text-[9px] uppercase tracking-wide transition-colors"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* REGISTRY 4: Firm Directory */}
              <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden shadow-sm">
                <div className="px-5 py-4 bg-white/[0.01] border-b border-white/5 flex justify-between items-center">
                  <h4 className="font-syncopate text-xs font-bold tracking-wider text-slate-200">
                    4. Active Staff Directory
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-500/15 text-slate-300 text-[10px] uppercase font-mono font-bold border border-white/5">
                    {users.length} Active Records
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        <th className="py-3.5 px-5">Staff ID</th>
                        <th className="py-3.5 px-5">Client Email</th>
                        <th className="py-3.5 px-5">Contact Details</th>
                        <th className="py-3.5 px-5 font-mono">Password (Admin View)</th>
                        <th className="py-3.5 px-5 text-right">Access Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300">
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                            Database firm directory empty. Add staff registers to deploy work.
                          </td>
                        </tr>
                      ) : (
                        users.map(u => (
                          <tr key={u.id} className="hover:bg-white/[0.01] text-xs transition-colors">
                            <td className="py-3.5 px-5 font-bold text-[#00d2ff]">{u.id}</td>
                            <td className="py-3.5 px-5 font-mono text-slate-400 text-[11px]">{u.email}</td>
                            <td className="py-3.5 px-5 font-mono text-slate-400 text-[11px]">{u.phone}</td>
                            <td className="py-3.5 px-5 font-bold tracking-widest text-[#9d50bb]">{u.pass}</td>
                            <td className="py-3.5 px-5 text-right space-x-2">
                              <button
                                onClick={() => setEditStaffUser(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] uppercase font-bold transition-colors"
                              >
                                <Edit size={10} />
                                <span>Modify</span>
                              </button>
                              <button
                                onClick={() => handleDeleteStaff(u.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] uppercase font-bold transition-colors"
                              >
                                <Trash2 size={10} />
                                <span>Expel</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* VIEW: STAFF MEMBER HUD CLIENT */}
          {activeView === 'USER' && currentUser && (
            <motion.div
              id="user-dashboard"
              key="view-user"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8 py-4 animate-fade-in"
            >
              {/* Mission counter header strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-[#00d2ff]/20 bg-[#00d2ff]/5">
                <div>
                  <h2 className="font-syncopate text-xs tracking-wider font-extrabold text-[#00d2ff]">
                    STAFF CONSOLE HUD: {currentUser.id}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Complete your assigned task deliverables sequentially and upload finished files for verification.
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#00d2ff]/20 bg-[#050505]/80">
                  <div className={`w-2.5 h-2.5 rounded-full ${myPendingQueue.length > 0 ? 'bg-amber-400 animate-ping' : 'bg-green-400 border border-green-300'}`} />
                  <span className="font-mono text-xs font-bold tracking-widest">
                    ACTIVE MISSIONS: {myPendingQueue.length}
                  </span>
                </div>
              </div>

              {/* CURRENT ACTIVE TOP PRIORITY MISSION CARD */}
              <div className="space-y-4">
                <h3 className="font-syncopate text-[10px] font-bold text-slate-400 tracking-widest uppercase">
                  ACTIVE TASK DIRECTIVE
                </h3>

                {!activeTaskInProgress ? (
                  <motion.div
                    initial={{ scale: 0.98, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-10 rounded-2xl border border-white/5 bg-glass text-center text-slate-400 space-y-3"
                  >
                    <CheckCircle2 className="mx-auto text-emerald-400 animate-pulse" size={40} />
                    <h4 className="font-syncopate text-sm font-bold tracking-widest text-[#00d2ff]">
                      ALL CORE DIRECTIVES COMPLETE!
                    </h4>
                    <p className="text-xs max-w-xs mx-auto">
                      There are no active client tasks currently assigned to your roster. Take proper rest!
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ y: 15, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className={`p-6 rounded-2xl bg-[#0c0a1a]/80 bg-glass border relative ${
                      activeTaskInProgress.is_urgent
                        ? 'border-red-500 shadow-neon-danger'
                        : 'border-[#00d2ff]/20 shadow-neon-primary'
                    }`}
                  >
                    {/* Urgent attention header */}
                    {activeTaskInProgress.is_urgent && (
                      <div className="absolute -top-3.5 left-6 flex items-center gap-2 px-3  py-1 rounded bg-red-600 text-white font-bold tracking-widest uppercase text-[9px] animate-blink shadow-lg shadow-red-600/30">
                        <Flame size={10} /> CRITICAL URGENT DEMAND
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          Active Client Partner:
                        </div>
                        <h4 className="text-xl font-extrabold text-white tracking-wide uppercase mt-0.5">
                          {activeTaskInProgress.client_name}
                        </h4>
                      </div>

                      <div className="text-right">
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                          Assigned Chronology:
                        </div>
                        <span className="text-xs font-mono font-medium text-slate-400">
                          {new Date(activeTaskInProgress.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Critique / Rejection block */}
                    {activeTaskInProgress.status === 'REJECTED' && (
                      <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border-l-4 border-amber-500 text-slate-200">
                        <div className="flex gap-2 items-center text-amber-400 mb-1.5">
                          <AlertCircle size={16} />
                          <h5 className="text-xs font-bold tracking-wider uppercase font-syncopate">
                            Correction Loop Raised (Critique #{activeTaskInProgress.reject_count})
                          </h5>
                        </div>
                        <p className="text-xs font-semibold italic text-amber-200">
                          &ldquo;{activeTaskInProgress.rejection_reason}&rdquo;
                        </p>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          Task directives / Scope of Work:
                        </div>
                        <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-200 font-medium whitespace-pre-line leading-relaxed">
                          {activeTaskInProgress.task_desc}
                        </div>
                      </div>

                      {/* File Drag drop uploader */}
                      <div className="space-y-2">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          Artifact deliverance / Upload file:
                        </div>

                        <div
                          onDragEnter={handleDrag}
                          onDragOver={handleDrag}
                          onDragLeave={handleDrag}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                            dragActive
                              ? 'border-[#00d2ff] bg-[#00d2ff]/5'
                              : selectedFileForUpload
                              ? 'border-emerald-500/50 bg-emerald-500/5'
                              : 'border-white/10 hover:border-[#00d2ff]/50 bg-white/5 hover:bg-white/[0.08]'
                          }`}
                        >
                          <input
                            id="file-input"
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                setSelectedFileForUpload(e.target.files[0]);
                              }
                            }}
                          />

                          <div className="flex flex-col items-center gap-2">
                            {selectedFileForUpload ? (
                              <>
                                <CheckCircle2 className="text-emerald-400" size={30} />
                                <div>
                                  <span className="block text-xs font-bold text-slate-200">
                                    {selectedFileForUpload.name}
                                  </span>
                                  <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                                    {(selectedFileForUpload.size / (1024 * 1024)).toFixed(2)} MB • Ready for delivery
                                  </span>
                                </div>
                              </>
                            ) : (
                              <>
                                <FileUp className="text-[#00d2ff] animate-pulse" size={30} />
                                <div>
                                  <span className="block text-xs font-bold text-slate-200">
                                    Drag and drop your deliverable asset file, or click to browse
                                  </span>
                                  <span className="block text-[10px] text-slate-500 mt-0.5 uppercase tracking-wider">
                                    PDF, XLS, PNG, ZIP, DOCX, ETC (MAX 100MB)
                                  </span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-2">
                        {selectedFileForUpload && (
                          <button
                            id="clear-selected-file"
                            onClick={() => setSelectedFileForUpload(null)}
                            className="px-4 py-3 rounded-xl font-bold uppercase text-[10px] tracking-wider border border-white/10 hover:bg-white/5 transition-colors text-slate-400"
                          >
                            Reset file
                          </button>
                        )}
                        <button
                          id="submit-mission-btn"
                          onClick={() => handleUploadTaskFile(activeTaskInProgress.autoId!)}
                          disabled={!selectedFileForUpload}
                          className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-[#00d2ff] text-white font-bold text-xs uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.01] shadow-lg shadow-emerald-500/10"
                        >
                          Submit Work artifact
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* USER HISTORIC RAW DATA */}
              <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden shadow-sm">
                <div className="px-5 py-4 bg-white/[0.01] border-b border-white/5 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <div>
                    <h4 className="font-syncopate text-xs font-bold tracking-wider text-slate-200 uppercase">
                      My Complete Client Dispatch History Logs
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5 uppercase">
                      Raw transactional log of all workload dispatches mapped to your roster ID.
                    </p>
                  </div>

                  <button
                    id="user-export-excel-btn"
                    onClick={handleExportUserToExcel}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-colors"
                  >
                    <FileSpreadsheet size={14} />
                    <span>Download Personal Excel ledger</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        <th className="py-3.5 px-5">Dispatched Date</th>
                        <th className="py-3.5 px-5">Client partner</th>
                        <th className="py-3.5 px-5">Mission Objective scope</th>
                        <th className="py-3.5 px-5">Priority</th>
                        <th className="py-3.5 px-5">Status Indicator</th>
                        <th className="py-3.5 px-5 text-center">Correction Loops</th>
                        <th className="py-3.5 px-5">Artifact Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300">
                      {tasks.filter(t => t.staff_id === currentUser.id).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                            No dispatch history logs registered yet.
                          </td>
                        </tr>
                      ) : (
                        tasks
                          .filter(t => t.staff_id === currentUser.id)
                          .sort((a, b) => b.timestamp - a.timestamp)
                          .map(t => (
                            <tr key={t.autoId} className="hover:bg-white/[0.01] text-xs transition-colors">
                              <td className="py-3.5 px-5 font-mono text-[11px] text-slate-400">
                                {new Date(t.timestamp).toLocaleDateString()}
                              </td>
                              <td className="py-3.5 px-5 font-bold text-white">{t.client_name}</td>
                              <td className="py-3.5 px-5 text-slate-400 max-w-xs truncate" title={t.task_desc}>
                                {t.task_desc}
                              </td>
                              <td className="py-3.5 px-5">
                                {t.is_urgent ? (
                                  <span className="inline-block text-[10px] font-bold text-red-400 tracking-wider">
                                    URGENT
                                  </span>
                                ) : (
                                  <span className="text-slate-500">STANDARD</span>
                                )}
                              </td>
                              <td className="py-3.5 px-5">
                                <span className={`inline-block font-bold text-[10px] ${
                                  t.status === 'COMPLETED' ? 'text-emerald-400' :
                                  t.status === 'SUBMITTED' ? 'text-indigo-400' :
                                  t.status === 'REJECTED' ? 'text-red-400' : 'text-amber-400'
                                }`}>
                                  {t.status === 'SUBMITTED' ? 'WORK SUBMITTED' : t.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-center font-bold text-slate-400">
                                {t.reject_count || 0}
                              </td>
                              <td className="py-3.5 px-5 text-slate-400 font-mono text-[11px] truncate max-w-[120px]">
                                {t.file ? t.file.name : '—'}
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="mt-auto py-6 border-t border-white/5 bg-[#050505]">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-1">
          <p className="text-[10px] text-slate-500 font-mono tracking-widest uppercase">
            BHAVIN & CO. • WORKFLOW QUEUE LEDGER SYSTEM
          </p>
          <p className="text-[9px] text-slate-600 font-mono text-center">
            Security clearance verified. All sessions ledgered. Powered by Dexie and SheetJS.
          </p>
        </div>
      </footer>

      {/* ALL REGISTERED MODAL DIALOGUES */}
      <LoginModal
        isOpen={isLoginModalOpen}
        mode={loginModalMode}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        validateCredentials={validateCredentials}
      />

      <RejectionModal
        isOpen={!!rejectionTargetTask}
        clientName={rejectionTargetTask?.client_name || ''}
        taskTitle={rejectionTargetTask?.task_desc || ''}
        onSubmit={(reason) => {
          if (rejectionTargetTask) {
            handleModifyTaskStatus(rejectionTargetTask.autoId!, 'REJECTED', reason);
          }
        }}
        onClose={() => setRejectionTargetTask(null)}
      />

      <EditStaffModal
        isOpen={!!editStaffUser}
        user={editStaffUser}
        onSubmit={handleSaveStaffEdit}
        onClose={() => setEditStaffUser(null)}
      />
    </div>
  );
}
