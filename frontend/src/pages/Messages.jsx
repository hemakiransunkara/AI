import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { FiSend, FiMessageSquare, FiSearch } from 'react-icons/fi';
import { messageAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Messages = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { conversationId: paramConvId } = useParams();
  const [searchParams] = useSearchParams();
  const recipientId = searchParams.get('recipient');

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeConvId, setActiveConvId] = useState(paramConvId || null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const { data } = await messageAPI.getConversations();
        setConversations(data.data);

        if (recipientId && !activeConvId) {
          const { data: convData } = await messageAPI.getOrCreate({ recipientId });
          setActiveConvId(convData.data._id);
          setConversations((prev) => {
            const exists = prev.find((c) => c._id === convData.data._id);
            return exists ? prev : [convData.data, ...prev];
          });
        }
      } catch {
        toast.error('Failed to load conversations');
      } finally {
        setLoading(false);
      }
    };
    loadConversations();
  }, [recipientId]);

  useEffect(() => {
    if (!activeConvId) return;
    messageAPI.getMessages(activeConvId)
      .then(({ data }) => { setMessages(data.data); scrollToBottom(); })
      .catch(() => {});
  }, [activeConvId]);

  useEffect(() => {
    if (!socket || !activeConvId) return;
    socket.emit('joinConversation', activeConvId);

    socket.on('newMessage', (msg) => {
      if (msg.conversation === activeConvId) {
        setMessages((prev) => [...prev, msg]);
        scrollToBottom();
      }
    });

    socket.on('userTyping', ({ userId: uid, isTyping }) => {
      if (uid !== user?.id) setTyping(isTyping);
    });

    return () => {
      socket.emit('leaveConversation', activeConvId);
      socket.off('newMessage');
      socket.off('userTyping');
    };
  }, [socket, activeConvId]);

  useEffect(() => { scrollToBottom(); }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConvId) return;
    setSending(true);
    try {
      if (socket) {
        socket.emit('sendMessage', { conversationId: activeConvId, text: text.trim() });
      } else {
        const { data } = await messageAPI.send(activeConvId, { text: text.trim() });
        setMessages((prev) => [...prev, data.data]);
      }
      setText('');
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleTyping = (val) => {
    setText(val);
    if (socket && activeConvId) {
      socket.emit('typing', { conversationId: activeConvId, isTyping: true });
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing', { conversationId: activeConvId, isTyping: false });
      }, 1500);
    }
  };

  const getOtherParticipant = (conversation) => {
    return conversation.participants?.find((p) => p._id !== user?.id) || {};
  };

  if (loading) return <LoadingSpinner fullScreen />;

  const activeConversation = conversations.find((c) => c._id === activeConvId);
  const otherUser = activeConversation ? getOtherParticipant(activeConversation) : null;

  return (
    <div className="page-container py-4">
      <div className="flex gap-0 h-[calc(100vh-8rem)] rounded-2xl overflow-hidden border border-dark-700">
        {/* Sidebar */}
        <div className="w-72 flex-shrink-0 bg-dark-900 border-r border-dark-700 flex flex-col">
          <div className="p-4 border-b border-dark-700">
            <h2 className="text-lg font-semibold text-white mb-3">Messages</h2>
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input type="text" placeholder="Search..." className="input-field pl-9 py-2 text-sm" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <FiMessageSquare size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No conversations yet</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const other = getOtherParticipant(conv);
                return (
                  <button
                    key={conv._id}
                    onClick={() => setActiveConvId(conv._id)}
                    className={`w-full p-4 flex items-start gap-3 hover:bg-dark-800 transition-colors text-left ${activeConvId === conv._id ? 'bg-dark-800 border-l-2 border-primary-600' : ''}`}
                  >
                    {other?.avatar?.url ? (
                      <img src={other.avatar.url} className="w-10 h-10 rounded-full object-cover flex-shrink-0" alt="" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        {other?.name?.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{other?.name}</p>
                      <p className="text-xs text-gray-400 truncate">{conv.lastMessage?.text || 'Start a conversation'}</p>
                    </div>
                    {conv.lastMessage?.timestamp && (
                      <span className="text-xs text-gray-600 flex-shrink-0">{format(new Date(conv.lastMessage.timestamp), 'h:mm a')}</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat area */}
        {activeConvId && otherUser ? (
          <div className="flex-1 flex flex-col bg-dark-950">
            {/* Header */}
            <div className="p-4 border-b border-dark-700 flex items-center gap-3 bg-dark-900">
              {otherUser?.avatar?.url ? (
                <img src={otherUser.avatar.url} className="w-10 h-10 rounded-full object-cover" alt="" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white text-sm font-bold">
                  {otherUser?.name?.charAt(0)}
                </div>
              )}
              <div>
                <p className="font-medium text-white">{otherUser?.name}</p>
                <p className="text-xs text-gray-400 capitalize">{otherUser?.role}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => {
                const isMe = msg.sender?._id === user?.id || msg.sender === user?.id;
                return (
                  <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                      isMe
                        ? 'bg-primary-600 text-white rounded-br-sm'
                        : 'bg-dark-800 text-gray-200 rounded-bl-sm'
                    }`}>
                      <p>{msg.text}</p>
                      <p className={`text-xs mt-1 ${isMe ? 'text-primary-200' : 'text-gray-500'}`}>
                        {format(new Date(msg.createdAt), 'h:mm a')}
                      </p>
                    </div>
                  </div>
                );
              })}
              {typing && (
                <div className="flex justify-start">
                  <div className="bg-dark-800 text-gray-400 px-4 py-2.5 rounded-2xl rounded-bl-sm text-sm">
                    <span className="flex gap-1">{[0, 1, 2].map((i) => (
                      <span key={i} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.1}s` }} />
                    ))}</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 border-t border-dark-700 flex gap-3">
              <input
                type="text"
                value={text}
                onChange={(e) => handleTyping(e.target.value)}
                placeholder="Type a message..."
                className="input-field flex-1"
              />
              <button type="submit" disabled={sending || !text.trim()} className="p-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl disabled:opacity-50 transition-colors">
                <FiSend size={16} />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 bg-dark-950">
            <FiMessageSquare size={48} className="mb-4 opacity-20" />
            <p className="text-lg font-medium text-gray-400">Select a conversation</p>
            <p className="text-sm">Choose from your existing conversations or start a new one</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
