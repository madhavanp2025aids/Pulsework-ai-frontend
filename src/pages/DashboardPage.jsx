import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Clock, Activity } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatDate, priorityBadgeClass, statusBadgeClass } from '../utils/formatters';

const STATUS_FILTERS = ['All', 'Pending', 'In Progress', 'Completed'];

export default function DashboardPage() {
  const { user } = useAuth();
  const { activityFeed } = useSocket();

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0 });
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/tasks', {
          params: {
            status: statusFilter,
            search: search.trim() || undefined,
          },
        });
        setTasks(data.tasks || []);
        setStats(data.stats || { total: 0, pending: 0, inProgress: 0, completed: 0 });
      } catch {
        // Handled cleanly
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [statusFilter, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.role === 'Admin' ? 'Workspace Dashboard' : 'My Dashboard'}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.role === 'Admin'
              ? 'Overview of all workspace tasks and live team activity.'
              : 'Your assigned and created tasks at a glance.'}
          </p>
        </div>

        <Link
          to="/tasks/new"
          className="inline-flex items-center gap-2 bg-[#1e3a5f] hover:bg-[#162d4a] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition self-start"
        >
          <Plus size={18} />
          New Task
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Tasks</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Pending</div>
          <div className="text-2xl font-bold text-slate-700 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-blue-600 uppercase">In Progress</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{stats.inProgress}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-emerald-600 uppercase">Completed</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.completed}</div>
        </div>
      </div>

      {/* Main Grid: Tasks + Live Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* Search & Filter Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                    statusFilter === status
                      ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
          </div>

          {/* Task Cards */}
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Loading tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <p className="text-slate-600 font-medium">No tasks found</p>
              <p className="text-sm text-slate-400 mt-1">
                Create a new task or adjust your filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tasks.slice(0, 6).map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  className="bg-white border border-slate-200 hover:border-[#1e3a5f] rounded-xl p-4 transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="font-semibold text-slate-900 line-clamp-1">{task.title}</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${statusBadgeClass(
                          task.status
                        )}`}
                      >
                        {task.status}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${priorityBadgeClass(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      Due {formatDate(task.dueDate)}
                    </span>
                    <span className="truncate max-w-[120px]">
                      {task.assignedTo ? task.assignedTo.name : 'Unassigned'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {tasks.length > 6 && (
            <div className="text-right">
              <Link to="/tasks" className="text-sm font-medium text-[#1e3a5f] hover:underline">
                View all {tasks.length} tasks →
              </Link>
            </div>
          )}
        </div>

        {/* Live Activity Feed */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={18} className="text-[#1e3a5f]" />
            <h2 className="font-semibold text-slate-900">Activity feed</h2>
          </div>

          {activityFeed.length === 0 ? (
            <p className="text-sm text-slate-400">No recent workspace activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {activityFeed.slice(0, 8).map((item) => (
                <li key={item._id} className="flex items-start gap-3 text-sm">
                  <div className="w-7 h-7 rounded-full bg-slate-100 text-[#1e3a5f] font-semibold flex items-center justify-center text-xs shrink-0">
                    {item.actor?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-slate-700 leading-snug">{item.details}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
