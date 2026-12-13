import express from 'express';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { createServer } from 'http';
import cors from 'cors';
import connectdb from './config/db.js';
import { userRoutes } from './routes/userRoutes.js';
import { errorHandler, notFound } from './middlewares/errorMiddleware.js';
import { chatRoutes } from './routes/chatRoutes.js';
import { messageRoutes } from './routes/messageRoutes.js';

dotenv.config();
connectdb();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('API running');
});

app.use('/api/user', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/message', messageRoutes);

/////// Error Handlers if the request goes to the wrong route ///////////
app.use(notFound);
app.use(errorHandler);

const httpServer = createServer(app);

const io = new Server(httpServer, {
  pingTimeout: 60000,
  cors: {
    origin: true,
    methods: ['GET', 'POST'],
  },
});

// Shared across all connections: Map<userId, Set<socketId>>
const onlineUsers = new Map();

const emitOnlineUsers = () => {
  io.emit('online users', Array.from(onlineUsers.keys()));
};

io.on('connection', (socket) => {
  console.log('Connected to socket.io:', socket.id);

  // Join personal room for the logged-in user & mark online
  socket.on('setup', (userData) => {
    const rawId = typeof userData === 'string' ? userData : userData?._id;
    if (!rawId) return;

    const userId = String(rawId);
    socket.data.userId = userId;
    socket.join(userId);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    socket.emit('connected');
    emitOnlineUsers();
  });

  // Join a specific chat room
  socket.on('join chat', (roomId) => {
    if (!roomId) return;
    socket.join(String(roomId));
    console.log('User joined chat room:', roomId);
  });

  // Typing indicators
  socket.on('typing', (roomId) => {
    if (!roomId) return;
    socket.in(String(roomId)).emit('typing');
  });

  socket.on('stop typing', (roomId) => {
    if (!roomId) return;
    socket.in(String(roomId)).emit('stop typing');
  });

  // Broadcast new message to other participants in the chat
  socket.on('new message', (newMessageReceived) => {
    const chat = newMessageReceived?.chat;
    if (!chat?.users) return;

    const senderId = String(newMessageReceived.sender?._id || '');

    chat.users.forEach((u) => {
      const recipientId = String(typeof u === 'string' ? u : u?._id || '');
      if (!recipientId || recipientId === senderId) return;

      socket.in(recipientId).emit('message received', newMessageReceived);
    });
  });

  socket.on('disconnect', () => {
    const userId = socket.data.userId;
    if (userId && onlineUsers.has(userId)) {
      const userSockets = onlineUsers.get(userId);
      userSockets.delete(socket.id);
      if (userSockets.size === 0) {
        onlineUsers.delete(userId);
      }
      emitOnlineUsers();
    }
    console.log('Disconnected from socket:', socket.id);
  });
});

httpServer.listen(port, () => {
  console.log(`Server running on port ${port}`);
});