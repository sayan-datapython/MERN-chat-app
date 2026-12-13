import React, { useEffect, useState, useRef } from 'react';
import {
  Box,
  Flex,
  IconButton,
  Input,
  Spinner,
  Text,
  VStack,
  Avatar,
  Link,
} from '@chakra-ui/react';
import axios from 'axios';
import { io } from 'socket.io-client';
import EmojiPicker from 'emoji-picker-react';
import { ChatState } from '@/context/chatProvider.jsx';
import { toaster } from '@/components/ui/toaster';
import ProfileModal from './miscellaneous/ProfileModal.jsx';
import UpdateGroupChatModal from './miscellaneous/UpdateGroupChatModal.jsx';

const ENDPOINT = 'http://localhost:3000';
let socket;

// Animated bouncing dots for typing indicator
const TypingAnimation = ({ darkMode }) => (
  <Flex
    alignItems="center"
    gap={2}
    bg={darkMode ? 'gray.700' : '#FFFFFF'}
    color={darkMode ? 'white' : 'gray.700'}
    px={4}
    py={2.5}
    borderRadius="20px"
    maxW="fit-content"
    boxShadow="xs"
    alignSelf="flex-start"
  >
    <style>
      {`
        @keyframes typingBounce {
          0%, 80%, 100% {
            transform: translateY(0);
            opacity: 0.4;
          }
          40% {
            transform: translateY(-5px);
            opacity: 1;
          }
        }
        .typing-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background-color: ${darkMode ? '#ffffff' : '#4a5568'};
          display: inline-block;
          animation: typingBounce 1.4s infinite ease-in-out both;
        }
        .typing-dot:nth-child(1) {
          animation-delay: -0.32s;
        }
        .typing-dot:nth-child(2) {
          animation-delay: -0.16s;
        }
      `}
    </style>
    <Flex alignItems="center" gap="4px">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </Flex>
    <Text
      fontSize="xs"
      color={darkMode ? 'white' : 'gray.500'}
      fontStyle="italic"
    >
      typing...
    </Text>
  </Flex>
);

const SingleChat = ({ fetchAgain, setFetchAgain }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('darkMode') === 'true'
  );

  // Socket & typing states
  const [socketConnected, setSocketConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const selectedChatCompareRef = useRef(null);

  const { user, selectedChat, setSelectedChat } = ChatState();

  // Keep darkMode in sync with localStorage changes from navbar toggle
  useEffect(() => {
    const syncDarkMode = () => {
      setDarkMode(localStorage.getItem('darkMode') === 'true');
    };
    window.addEventListener('storage', syncDarkMode);
    const interval = setInterval(syncDarkMode, 250);
    return () => {
      window.removeEventListener('storage', syncDarkMode);
      clearInterval(interval);
    };
  }, []);

  const getSenderFull = (loggedUser, users) => {
    if (!loggedUser || !Array.isArray(users) || users.length < 2) return null;
    return users.find((u) => u._id !== loggedUser._id) || users.at(0);
  };

  // Connect socket once when logged-in user is available
  useEffect(() => {
    if (!user?._id) return;

    socket = io(ENDPOINT);
    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });
    socket.emit('setup', user);
    socket.on('connected', () => setSocketConnected(true));

    socket.on('typing', () => setIsTyping(true));
    socket.on('stop typing', () => setIsTyping(false));

    return () => {
      socket.off('connected');
      socket.off('typing');
      socket.off('stop typing');
      socket.disconnect();
    };
  }, [user]);

  // Fetch messages and join selected chat room
  const fetchMessages = async () => {
    if (!selectedChat) return;

    try {
      setLoading(true);
      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.get(
        `/api/message/${selectedChat._id}`,
        config
      );

      setMessages(data);
      setLoading(false);
      socket?.emit('join chat', selectedChat._id);
    } catch (error) {
      setLoading(false);
      toaster.create({
        title: 'Error occurred!',
        description:
          error.response?.data?.message || 'Failed to load the messages',
        type: 'error',
        duration: 4000,
        closable: true,
      });
    }
  };

  useEffect(() => {
    setIsTyping(false);
    fetchMessages();
    selectedChatCompareRef.current = selectedChat;
  }, [selectedChat]);

  // Listen for real-time incoming messages
  useEffect(() => {
    if (!socket) return;

    const handleMessageReceived = (newMessageReceived) => {
      const currentChat = selectedChatCompareRef.current;

      if (currentChat && currentChat._id === newMessageReceived.chat?._id) {
        setIsTyping(false);
        setMessages((prev) => [...prev, newMessageReceived]);
      }

      if (setFetchAgain) setFetchAgain((prev) => !prev);
    };

    socket.on('message received', handleMessageReceived);

    return () => {
      socket.off('message received', handleMessageReceived);
    };
  }, [setFetchAgain]);

  // Auto-scroll when messages or typing indicator change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Handle input change & emit typing events with debounce
  const handleTypingChange = (e) => {
    setNewMessage(e.target.value);

    if (!socketConnected || !socket || !selectedChat) return;

    if (!typing) {
      setTyping(true);
      socket.emit('typing', selectedChat._id);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    const timerLength = 2500;
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop typing', selectedChat._id);
      setTyping(false);
    }, timerLength);
  };

  // Send message to backend and broadcast via socket
  const dispatchMessage = async (content) => {
    if (!content.trim() || !selectedChat) return;

    if (socketConnected && socket) {
      socket.emit('stop typing', selectedChat._id);
      setTyping(false);
    }

    try {
      const config = {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post(
        '/api/message',
        {
          content: content.trim(),
          chatId: selectedChat._id,
        },
        config
      );

      if (socketConnected && socket) {
        socket.emit('new message', data);
      }

      setMessages((prev) => [...prev, data]);
      if (setFetchAgain) setFetchAgain((prev) => !prev);
    } catch (error) {
      toaster.create({
        title: 'Error occurred!',
        description:
          error.response?.data?.message || 'Failed to send the message',
        type: 'error',
        duration: 4000,
        closable: true,
      });
    }
  };

  const handleSendClick = async () => {
    if (!newMessage.trim()) return;
    const text = newMessage;
    setNewMessage('');
    setShowEmojiPicker(false);
    await dispatchMessage(text);
  };

  const sendMessage = async (e) => {
    if (e.key === 'Enter' && newMessage.trim()) {
      e.preventDefault();
      await handleSendClick();
    }
  };

  const onEmojiClick = (emojiData) => {
    setNewMessage((prev) => prev + emojiData.emoji);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.at(0);
    if (!file) return;

    try {
      setUploadingFile(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', 'chat-app');
      formData.append('cloud_name', 'tnrvpapi');

      const res = await fetch(
        'https://api.cloudinary.com/v1_1/tnrvpapi/auto/upload',
        {
          method: 'POST',
          body: formData,
        }
      );
      const data = await res.json();
      setUploadingFile(false);

      if (data.secure_url) {
        await dispatchMessage(`📎 ${file.name}: ${data.secure_url}`);
      } else {
        toaster.create({
          title: 'File upload failed',
          description: data.error?.message || 'Could not upload document',
          type: 'error',
          duration: 4000,
          closable: true,
        });
      }
    } catch (error) {
      setUploadingFile(false);
      toaster.create({
        title: 'Upload error',
        description: 'Network error while uploading file',
        type: 'error',
        duration: 4000,
        closable: true,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      toaster.create({
        title: 'Geolocation is not supported by your browser',
        type: 'warning',
        duration: 4000,
        closable: true,
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
        await dispatchMessage(`📍 My Location: ${mapsUrl}`);
      },
      () => {
        toaster.create({
          title: 'Location permission denied',
          description: 'Please allow location access in your browser settings',
          type: 'error',
          duration: 4000,
          closable: true,
        });
      }
    );
  };

  const renderMessageContent = (content) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = content.split(urlRegex);

    return parts.map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <Link
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            textDecoration="underline"
            fontWeight="medium"
            wordBreak="break-all"
            color={darkMode ? 'white' : undefined}
          >
            {part}
          </Link>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  const otherUser =
    selectedChat && !selectedChat.isGroupChat
      ? getSenderFull(user, selectedChat.users)
      : null;

  return (
    <>
      {selectedChat ? (
        <Flex
          flexDir="column"
          w="100%"
          h="100%"
          bg={darkMode ? 'gray.800' : undefined}
          color={darkMode ? 'white' : undefined}
        >
          {/* Top Chat Header */}
          <Flex
            fontSize={{ base: '22px', md: '26px' }}
            pb={3}
            px={2}
            w="100%"
            fontFamily="Work sans"
            justifyContent="space-between"
            alignItems="center"
            bg={darkMode ? 'gray.800' : undefined}
            color={darkMode ? 'white' : undefined}
            borderBottomWidth="1px"
            borderColor={darkMode ? 'gray.600' : 'gray.200'}
          >
            <Flex alignItems="center" gap={3}>
              <IconButton
                aria-label="Back to chats"
                display={{ base: 'flex', md: 'none' }}
                variant="ghost"
                bg={darkMode ? 'gray.700' : undefined}
                color={darkMode ? 'white' : 'black'}
                _hover={{ bg: darkMode ? 'gray.600' : 'gray.100' }}
                onClick={() => setSelectedChat(null)}
              >
                <i className="fa-solid fa-arrow-left"></i>
              </IconButton>

              <Avatar.Root
                size="sm"
                bg={selectedChat.isGroupChat ? 'teal.500' : undefined}
              >
                <Avatar.Fallback
                  name={
                    !selectedChat.isGroupChat
                      ? otherUser?.name
                      : selectedChat.chatName
                  }
                >
                  {selectedChat.isGroupChat ? (
                    <i className="fa-solid fa-users"></i>
                  ) : undefined}
                </Avatar.Fallback>
                {!selectedChat.isGroupChat && otherUser?.pic && (
                  <Avatar.Image src={otherUser.pic} />
                )}
              </Avatar.Root>

              <Text
                fontWeight="semibold"
                color={darkMode ? 'white' : undefined}
              >
                {!selectedChat.isGroupChat
                  ? otherUser?.name
                  : selectedChat.chatName.toUpperCase()}
              </Text>
            </Flex>

            <IconButton
              aria-label="View details"
              variant="ghost"
              bg={darkMode ? 'gray.700' : undefined}
              color={darkMode ? 'white' : 'black'}
              _hover={{ bg: darkMode ? 'gray.600' : 'gray.100' }}
              onClick={() => setIsProfileOpen(true)}
            >
              <i className="fa-solid fa-eye"></i>
            </IconButton>

            {selectedChat.isGroupChat ? (
              <UpdateGroupChatModal
                fetchAgain={fetchAgain}
                setFetchAgain={setFetchAgain}
                fetchMessages={fetchMessages}
                open={isProfileOpen}
                onOpenChange={(e) => setIsProfileOpen(e.open)}
              />
            ) : (
              <ProfileModal
                user={otherUser}
                open={isProfileOpen}
                onOpenChange={(e) => setIsProfileOpen(e.open)}
              />
            )}
          </Flex>

          {/* Messages Display Area */}
          <Flex
            flexDir="column"
            justifyContent="flex-end"
            p={3}
            bg={darkMode ? 'gray.800' : '#E8E8E8'}
            color={darkMode ? 'white' : undefined}
            w="100%"
            h="100%"
            borderRadius="lg"
            overflowY="hidden"
            mt={3}
            position="relative"
          >
            {loading ? (
              <Spinner
                size="xl"
                w={12}
                h={12}
                alignSelf="center"
                margin="auto"
                color={darkMode ? 'white' : '#4d58d4'}
              />
            ) : (
              <VStack
                align="stretch"
                gap={2}
                overflowY="auto"
                px={2}
                pb={2}
                h="100%"
                bg={darkMode ? 'gray.800' : undefined}
              >
                {messages.map((m) => {
                  const isOwnMessage = m.sender?._id === user?._id;

                  return (
                    <Flex
                      key={m._id}
                      justifyContent={isOwnMessage ? 'flex-end' : 'flex-start'}
                      alignItems="flex-end"
                      gap={2}
                    >
                      {!isOwnMessage && (
                        <Avatar.Root size="xs">
                          <Avatar.Fallback name={m.sender?.name} />
                          {m.sender?.pic && <Avatar.Image src={m.sender.pic} />}
                        </Avatar.Root>
                      )}

                      <Box
                        bg={
                          darkMode
                            ? isOwnMessage
                              ? 'gray.600'
                              : 'gray.700'
                            : isOwnMessage
                            ? '#BEE3F8'
                            : '#B9F5D0'
                        }
                        color={darkMode ? 'white' : 'black'}
                        borderRadius="20px"
                        px={4}
                        py={2}
                        maxW="75%"
                        boxShadow="xs"
                      >
                        {selectedChat.isGroupChat && !isOwnMessage && (
                          <Text
                            fontSize="xs"
                            fontWeight="bold"
                            color={darkMode ? 'white' : 'teal.700'}
                            mb={0.5}
                          >
                            {m.sender?.name}
                          </Text>
                        )}
                        <Text
                          fontSize="sm"
                          color={darkMode ? 'white' : 'black'}
                        >
                          {renderMessageContent(m.content)}
                        </Text>
                      </Box>
                    </Flex>
                  );
                })}

                {isTyping && <TypingAnimation darkMode={darkMode} />}

                <div ref={messagesEndRef} />
              </VStack>
            )}

            {/* Emoji Picker Popover */}
            {showEmojiPicker && (
              <Box position="absolute" bottom="65px" left="12px" zIndex={20}>
                <EmojiPicker onEmojiClick={onEmojiClick} />
              </Box>
            )}

            {/* Bottom Input & Action Controls */}
            <Flex
              mt={3}
              alignItems="center"
              gap={2}
              w="100%"
              bg={darkMode ? 'gray.800' : undefined}
            >
              <IconButton
                aria-label="Toggle emoji picker"
                variant="ghost"
                bg={darkMode ? 'gray.700' : undefined}
                color={darkMode ? 'white' : 'gray.600'}
                _hover={{ bg: darkMode ? 'gray.600' : 'gray.100' }}
                onClick={() => setShowEmojiPicker((prev) => !prev)}
              >
                <i className="fa-regular fa-face-smile"></i>
              </IconButton>

              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
              <IconButton
                aria-label="Attach file"
                variant="ghost"
                bg={darkMode ? 'gray.700' : undefined}
                color={darkMode ? 'white' : 'gray.600'}
                _hover={{ bg: darkMode ? 'gray.600' : 'gray.100' }}
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingFile ? (
                  <Spinner size="xs" />
                ) : (
                  <i className="fa-solid fa-paperclip"></i>
                )}
              </IconButton>

              <IconButton
                aria-label="Share current location"
                variant="ghost"
                bg={darkMode ? 'gray.700' : undefined}
                color={darkMode ? 'white' : 'gray.600'}
                _hover={{ bg: darkMode ? 'gray.600' : 'gray.100' }}
                onClick={handleShareLocation}
              >
                <i className="fa-solid fa-location-dot"></i>
              </IconButton>

              <Input
                variant="filled"
                bg={darkMode ? 'gray.700' : '#E0E0E0'}
                color={darkMode ? 'white' : 'black'}
                _placeholder={{ color: darkMode ? 'gray.300' : 'gray.500' }}
                placeholder="Enter a message..."
                value={newMessage}
                onChange={handleTypingChange}
                onKeyDown={sendMessage}
                borderRadius="full"
                px={4}
              />

              <IconButton
                aria-label="Send message"
                bg={darkMode ? 'gray.600' : '#4d58d4'}
                color="white"
                _hover={{ bg: darkMode ? 'gray.500' : '#3b45b5' }}
                borderRadius="full"
                onClick={handleSendClick}
                disabled={!newMessage.trim()}
              >
                <i className="fa-solid fa-paper-plane"></i>
              </IconButton>
            </Flex>
          </Flex>
        </Flex>
      ) : (
        <Flex
          alignItems="center"
          justifyContent="center"
          h="100%"
          w="100%"
          bg={darkMode ? 'gray.800' : undefined}
        >
          <Text
            fontSize="2xl"
            pb={3}
            fontFamily="Work sans"
            color={darkMode ? 'white' : 'gray.500'}
          >
            Click on a user to start chatting
          </Text>
        </Flex>
      )}
    </>
  );
};

export default SingleChat;