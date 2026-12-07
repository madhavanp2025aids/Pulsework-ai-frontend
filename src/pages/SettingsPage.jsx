import { ShieldCheck, Lock, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">Workspace security and role permissions overview.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Lock className="text-[#1e3a5f] mt-0.5" size={20} />
          <div>
            <h2 className="font-semibold text-slate-900 text-sm">Authentication Session</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Your session is secured with a signed JWT stored in an HttpOnly cookie. Tokens are
              never exposed to browser JavaScript.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
          <ShieldCheck className="text-[#1e3a5f] mt-0.5" size={20} />
          <div>
            <h2 className="font-semibold text-slate-900 text-sm">
              Your Role: <span className="text-[#1e3a5f]">{user?.role}</span>
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              {user?.role === 'Admin'
                ? 'As an Admin, you can view all workspace tasks, assign tasks to members, delete tasks, and manage team accounts.'
                : 'As a Member, you can view and update tasks assigned to you or created by you, upload attachments, generate AI summaries, and chat with teammates.'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
          <Bell className="text-[#1e3a5f] mt-0.5" size={20} />
          <div>
            <h2 className="font-semibold text-slate-900 text-sm">Real-Time Updates</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Socket.IO is active for instant task assignment alerts, live activity feed updates,
              and private team chat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
