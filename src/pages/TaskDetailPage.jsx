import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Sparkles, Upload, FileText, Trash2, Edit, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  formatFileSize,
  priorityBadgeClass,
  statusBadgeClass,
} from '../utils/formatters';

export default function TaskDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // File upload state
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // AI Summary state
  const [summarizing, setSummarizing] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    const fetchTask = async () => {
      try {
        const { data } = await api.get(`/tasks/${id}`);
        setTask(data.task);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load task');
      } finally {
        setLoading(false);
      }
    };
    fetchTask();
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    try {
      const { data } = await api.patch(`/tasks/${id}`, { status: newStatus });
      setTask(data.task);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File size must be 5 MB or less.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const { data } = await api.post(`/uploads/task/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setTask(data.task);
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveAttachment = async (attachmentId) => {
    try {
      const { data } = await api.delete(`/uploads/task/${id}/${attachmentId}`);
      setTask(data.task);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove attachment');
    }
  };

  const handleSummarize = async () => {
    setAiError('');
    if (!task?.description || task.description.trim().length < 5) {
      setAiError('Add a task description (at least 5 characters) before summarizing.');
      return;
    }

    setSummarizing(true);
    try {
      const { data } = await api.post('/ai/summarize', {
        taskId: task._id,
        title: task.title,
        description: task.description,
      });
      setTask((prev) => ({ ...prev, aiSummary: data.summary }));
    } catch (err) {
      setAiError(err.response?.data?.message || 'Failed to generate AI summary');
    } finally {
      setSummarizing(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm('Delete this task permanently?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      navigate('/tasks');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete task');
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading task details...</div>;
  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to Tasks
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to={`/tasks/${task._id}/edit`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg text-sm font-medium text-slate-700"
          >
            <Edit size={15} /> Edit
          </Link>
          {user?.role === 'Admin' && (
            <button
              onClick={handleDeleteTask}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 rounded-lg text-sm font-medium text-rose-700"
            >
              <Trash2 size={15} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Task Info & Attachments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{task.title}</h1>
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
                    {task.priority} Priority
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Update Status</label>
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed pt-2 border-t border-slate-100">
              {task.description || 'No description provided.'}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
              <div>
                <span className="block font-medium text-slate-700">Assigned To</span>
                {task.assignedTo ? task.assignedTo.name : 'Unassigned'}
              </div>
              <div>
                <span className="block font-medium text-slate-700">Created By</span>
                {task.createdBy?.name || 'Unknown'}
              </div>
              <div>
                <span className="block font-medium text-slate-700">Due Date</span>
                {formatDate(task.dueDate)}
              </div>
            </div>
          </div>

          {/* Attachments Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-semibold text-slate-900">Attachments</h2>

            {task.attachments?.length > 0 ? (
              <ul className="space-y-2">
                {task.attachments.map((file) => (
                  <li
                    key={file._id}
                    className="flex items-center justify-between p-3 border border-slate-200 rounded-lg text-sm"
                  >
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-[#1e3a5f] hover:underline font-medium truncate"
                    >
                      <FileText size={16} className="shrink-0" />
                      <span className="truncate">{file.filename}</span>
                      <span className="text-xs text-slate-400 font-normal">
                        ({formatFileSize(file.size)})
                      </span>
                    </a>

                    {(user?.role === 'Admin' ||
                      String(task.createdBy?._id) === String(user?._id)) && (
                      <button
                        onClick={() => handleRemoveAttachment(file._id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Remove attachment"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">No files attached yet.</p>
            )}

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-[#1e3a5f] rounded-xl p-6 cursor-pointer transition bg-slate-50">
              <Upload size={20} className="text-slate-500 mb-2" />
              <span className="text-sm font-medium text-slate-700">
                {uploading ? 'Uploading to cloud...' : 'Click to upload PNG, JPG, PDF, or TXT'}
              </span>
              <span className="text-xs text-slate-400 mt-1">Maximum file size: 5 MB</span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>

            {uploadError && (
              <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {uploadError}
              </p>
            )}
          </div>
        </div>

        {/* Right: AI Summary Card */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Sparkles size={18} className="text-[#1e3a5f]" />
                AI Summary
              </h2>
            </div>

            <button
              onClick={handleSummarize}
              disabled={summarizing}
              className="w-full bg-[#1e3a5f] hover:bg-[#162d4a] text-white font-medium py-2 rounded-lg text-sm transition disabled:opacity-60"
            >
              {summarizing ? 'Generating summary...' : 'Summarise'}
            </button>

            {aiError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                {aiError}
              </p>
            )}

            {task.aiSummary ? (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {task.aiSummary}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Click Summarise to generate an AI-powered overview and action items using Gemini.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
