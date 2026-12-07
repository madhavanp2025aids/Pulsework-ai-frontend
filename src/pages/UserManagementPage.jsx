import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, UserCheck, UserX } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { statusBadgeClass } from '../utils/formatters';

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const { data } = await api.patch(`/users/${userId}`, { role: newRole });
      setUsers((prev) => prev.map((u) => (u._id === userId ? data.user : u)));
      if (selectedUser?._id === userId) setSelectedUser(data.user);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleToggleActive = async (targetUser) => {
    try {
      const { data } = await api.patch(`/users/${targetUser._id}`, {
        isActive: !targetUser.isActive,
      });
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? data.user : u)));
      if (selectedUser?._id === targetUser._id) setSelectedUser(data.user);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleViewUserDetails = async (userId) => {
    try {
      const { data } = await api.get(`/users/${userId}`);
      setSelectedUser(data.user);
      setAssignedTasks(data.assignedTasks || []);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to load user details');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Shield size={22} className="text-[#1e3a5f]" />
          User Management
        </h1>
        <p className="text-sm text-slate-500">
          Manage team roles, account status, and view assigned tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Users Table */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u._id}
                    className={`hover:bg-slate-50 ${
                      selectedUser?._id === u._id ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleViewUserDetails(u._id)}
                        className="text-left hover:underline font-medium text-slate-900"
                      >
                        {u.name}
                      </button>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        disabled={String(u._id) === String(currentUser?._id)}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs bg-white disabled:opacity-60"
                      >
                        <option value="Member">Member</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${
                          u.isActive
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {String(u._id) !== String(currentUser?._id) && (
                        <button
                          onClick={() => handleToggleActive(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                            u.isActive
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {u.isActive ? (
                            <>
                              <UserX size={14} /> Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck size={14} /> Activate
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Selected User Details + Assigned Tasks */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 h-fit space-y-4">
          <h2 className="font-semibold text-slate-900">Member Details</h2>
          {!selectedUser ? (
            <p className="text-sm text-slate-400">
              Click any user's name to view their details and assigned tasks.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="text-sm space-y-1">
                <div className="font-semibold text-slate-900">{selectedUser.name}</div>
                <div className="text-slate-500">{selectedUser.email}</div>
                <div className="text-xs text-slate-500">
                  Department: {selectedUser.department || 'General'}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
                  Assigned Tasks ({assignedTasks.length})
                </h3>
                {assignedTasks.length === 0 ? (
                  <p className="text-xs text-slate-400">No tasks assigned yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {assignedTasks.map((t) => (
                      <li key={t._id} className="text-sm flex items-center justify-between gap-2">
                        <Link
                          to={`/tasks/${t._id}`}
                          className="text-[#1e3a5f] hover:underline truncate"
                        >
                          {t.title}
                        </Link>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full border shrink-0 ${statusBadgeClass(
                            t.status
                          )}`}
                        >
                          {t.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
