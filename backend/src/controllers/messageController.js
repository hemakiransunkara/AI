const asyncHandler = require('express-async-handler');
const { Conversation, Message } = require('../models/Message');
const User = require('../models/User');

exports.getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user.id })
    .populate('participants', 'name avatar role')
    .populate('booking', 'bookingId status')
    .sort({ updatedAt: -1 });

  res.json({ success: true, data: conversations });
});

exports.getOrCreateConversation = asyncHandler(async (req, res) => {
  const { recipientId, bookingId } = req.body;

  const recipient = await User.findById(recipientId);
  if (!recipient) {
    res.status(404);
    throw new Error('User not found');
  }

  let conversation = await Conversation.findOne({
    participants: { $all: [req.user.id, recipientId] },
    ...(bookingId && { booking: bookingId }),
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user.id, recipientId],
      booking: bookingId || undefined,
    });
  }

  const populated = await Conversation.findById(conversation._id)
    .populate('participants', 'name avatar role')
    .populate('booking', 'bookingId status');

  res.json({ success: true, data: populated });
});

exports.getMessages = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const conversation = await Conversation.findById(req.params.conversationId);

  if (!conversation) {
    res.status(404);
    throw new Error('Conversation not found');
  }

  if (!conversation.participants.includes(req.user.id)) {
    res.status(403);
    throw new Error('Not authorized to view this conversation');
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Message.countDocuments({ conversation: req.params.conversationId, isDeleted: false });

  const messages = await Message.find({ conversation: req.params.conversationId, isDeleted: false })
    .populate('sender', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  // Mark messages as read
  await Message.updateMany(
    {
      conversation: req.params.conversationId,
      sender: { $ne: req.user.id },
      readBy: { $ne: req.user.id },
    },
    { $push: { readBy: req.user.id } }
  );

  res.json({
    success: true,
    data: messages.reverse(),
    pagination: { total, page: parseInt(page), limit: parseInt(limit) },
  });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const { text, attachments } = req.body;
  const conversation = await Conversation.findById(req.params.conversationId);

  if (!conversation) {
    res.status(404);
    throw new Error('Conversation not found');
  }

  if (!conversation.participants.map(String).includes(req.user.id)) {
    res.status(403);
    throw new Error('Not authorized to send messages in this conversation');
  }

  const message = await Message.create({
    conversation: req.params.conversationId,
    sender: req.user.id,
    text,
    attachments: attachments || [],
    readBy: [req.user.id],
  });

  conversation.lastMessage = { text, sender: req.user.id, timestamp: new Date() };
  // Update unread count for other participants
  conversation.participants.forEach((participantId) => {
    if (participantId.toString() !== req.user.id) {
      const current = conversation.unreadCount.get(participantId.toString()) || 0;
      conversation.unreadCount.set(participantId.toString(), current + 1);
    }
  });
  await conversation.save();

  const populatedMessage = await Message.findById(message._id).populate('sender', 'name avatar');
  res.status(201).json({ success: true, data: populatedMessage });
});
