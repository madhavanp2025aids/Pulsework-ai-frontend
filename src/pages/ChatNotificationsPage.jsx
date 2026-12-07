import { useEffect, useState, useRef } from 'react';
import { Send, Bell, CheckCheck, MessageSquare } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function ChatNotificationsPage() {
  const { user } = useAuth();
  const {
    socket,
    onlineUsers,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSocket();

  const [teammates, setTeammates] = useState([]);
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const { data } = await api.get('/users/team');
        const others = (data.users || []).filter((u) => String(u._id) !== String(user?._id));
        setTeammates(others);
        if (others.length > 0 && !selectedPeer) {
          setSelectedPeer(others[0]);
        }
      } catch {
        // Ignore
      }
    };
    fetchTeam();
  }, [user?._id]);

  // Load chat history when selectedPeer changes
  useEffect(() => {
    if (!selectedPeer) return;
    const loadHistory = async () => {
      try {
        const { data } = await api.get(`/chat/${selectedPeer._id}`);
        setMessages(data.messages || []);
      } catch {
        setMessages([]);
      }
    };
    loadHistory();
  }, [selectedPeer]);

  // Listen for real-time incoming messages
  useEffect(() => {
    if (!socket) return;
    const handleReceive = (msg) => {
      const senderId = String(msg.sender?._id || msg.sender);
      const recipientId = String(msg.recipient?._id || msg.recipient);
      const peerId = String(selectedPeer?._id || '');
      const myId = String(user?._id || '');

      const belongsToOpenChat =
        (senderId === peerId && recipientId === myId) ||
        (senderId === myId && recipientId === peerId);

      if (belongsToOpenChat) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    socket.on('chat:receive', handleReceive);
    return () => socket.off('chat:receive', handleReceive);
  }, [socket, selectedPeer, user?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!socket || !selectedPeer || !text.trim()) return;
    socket.emit('chat:send', {
      recipientId: selectedPeer._id,
      content: text.trim(),
    });
    setText('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team Chat & Notifications</h1>
        <p className="text-sm text-slate-500">
          Real-time private messaging and live task notifications.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left & Center: Private Chat */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row h-[520px]">
          {/* Teammates List */}
          <div className="w-full sm:w-56 border-b sm:border-b-0 sm:border-r border-slate-200 p-3 overflow-y-auto bg-slate-50">
            <h2 className="text-xs font-semibold text-slate-500 uppercase px-2 mb-2">
              Team Members
            </h2>
            {teammates.length === 0 ? (
              <p className="text-xs text-slate-400 px-2">No other teammates yet.</p>
            ) : (
              <ul className="space-y-1">
                {teammates.map((peer) => {
                  const isOnline = onlineUsers.includes(String(peer._id));
                  const isSelected = selectedPeer?._id === peer._id;
                  return (
                    <li key={peer._id}>
                      <button
                        onClick={() => setSelectedPeer(peer)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition ${
                          isSelected
                            ? 'bg-[#1e3a5f] text-white'
                            : 'hover:bg-slate-200/70 text-slate-700'
                        }`}
                      >
                        <span className="truncate font-medium">{peer.name}</span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            isOnline ? 'bg-emerald-400' : 'bg-slate-300'
                          }`}
                          title={isOnline ? 'Online' : 'Offline'}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Active Chat Window */}
          <div className="flex-1 flex flex-col">
            {!selectedPeer ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-sm p-6">
                <MessageSquare size={28} className="mb-2" />
                Select a teammate to start chatting
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{selectedPeer.name}</div>
                    <div className="text-xs text-slate-500">
                      {onlineUsers.includes(String(selectedPeer._id)) ? 'Online' : 'Offline'} •{' '}
                      {selectedPeer.role}
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
                  {messages.length === 0 ? (
                    <p className="text-center text-xs text-slate-400 mt-8">
                      No messages yet. Say hello!
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMine = String(msg.sender?._id || msg.sender) === String(user?._id);
                      return (
                        <div
                          key={msg._id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[75%] px-3.5 py-2 rounded-xl text-sm ${
                              isMine
                                ? 'bg-[#1e3a5f] text-white'
                                : 'bg-white border border-slate-200 text-slate-800'
                            }`}
                          >
                            <p>{msg.content}</p>
                            <div
                              className={`text-[10px] mt-1 ${
                                isMine ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-slate-200 bg-white flex gap-2"
                >
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`Message ${selectedPeer.name}...`}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                  />
                  <button
                    type="submit"
                    className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
                  >
                    <Send size={15} />
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Right: Notifications */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col h-[520px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Bell size={18} className="text-[#1e3a5f]" />
              Notifications {unreadCount > 0 && `(${unreadCount})`}
            </h2>
            {unreadCount > 0 && (
              <button
                onClick={markAllNotificationsRead}
                className="text-xs text-[#1e3a5f] hover:underline flex items-center gap-1"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5">
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-400">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  onClick={() => !n.isRead && markNotificationRead(n._id)}
                  className={`p-3 rounded-lg border text-sm cursor-pointer transition ${
                    n.isRead
                      ? 'bg-white border-slate-100 text-slate-600'
                      : 'bg-blue-50/60 border-blue-200 text-slate-900 font-medium'
                  }`}
                >
                  <p>{n.message}</p>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
