const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Message, Conversation } = require('../models/Message');

const setupSocket = (io) => {
  const onlineUsers = new Map();

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    onlineUsers.set(userId, socket.id);
    console.log(`User connected: ${socket.user.name} (${userId})`);

    // Notify others of online status
    socket.broadcast.emit('userOnline', userId);

    // Get online status
    socket.on('getOnlineUsers', () => {
      socket.emit('onlineUsers', Array.from(onlineUsers.keys()));
    });

    // Join conversation room
    socket.on('joinConversation', (conversationId) => {
      socket.join(`conversation:${conversationId}`);
    });

    // Leave conversation room
    socket.on('leaveConversation', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // Send message
    socket.on('sendMessage', async (data) => {
      try {
        const { conversationId, text, attachments } = data;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.map(String).includes(userId)) {
          socket.emit('error', { message: 'Conversation not found or unauthorized' });
          return;
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          text,
          attachments: attachments || [],
          readBy: [userId],
        });

        conversation.lastMessage = { text, sender: userId, timestamp: new Date() };
        conversation.participants.forEach((participantId) => {
          const pid = participantId.toString();
          if (pid !== userId) {
            const current = conversation.unreadCount.get(pid) || 0;
            conversation.unreadCount.set(pid, current + 1);
          }
        });
        await conversation.save();

        const populatedMessage = await Message.findById(message._id).populate('sender', 'name avatar');

        // Emit to all in the conversation room
        io.to(`conversation:${conversationId}`).emit('newMessage', populatedMessage);

        // Notify participants not in room
        conversation.participants.forEach((participantId) => {
          const pid = participantId.toString();
          if (pid !== userId) {
            const participantSocketId = onlineUsers.get(pid);
            if (participantSocketId) {
              io.to(participantSocketId).emit('messageNotification', {
                conversationId,
                message: populatedMessage,
              });
            }
          }
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Typing indicators
    socket.on('typing', ({ conversationId, isTyping }) => {
      socket.to(`conversation:${conversationId}`).emit('userTyping', {
        userId,
        name: socket.user.name,
        isTyping,
      });
    });

    // Mark messages as read
    socket.on('markRead', async ({ conversationId }) => {
      try {
        await Message.updateMany(
          { conversation: conversationId, sender: { $ne: userId }, readBy: { $ne: userId } },
          { $push: { readBy: userId } }
        );

        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          conversation.unreadCount.set(userId, 0);
          await conversation.save();
        }

        socket.to(`conversation:${conversationId}`).emit('messagesRead', { conversationId, userId });
      } catch (err) {
        console.error('Mark read error:', err);
      }
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('userOffline', userId);
      console.log(`User disconnected: ${socket.user.name}`);
    });
  });
};

module.exports = setupSocket;
