import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Stack,
  Text,
  Flex,
  Spinner,
  Avatar,
} from '@chakra-ui/react';
import axios from 'axios';
import { ChatState } from '@/context/chatProvider.jsx';
import { toaster } from '@/components/ui/toaster';
import GroupChatModal from './miscellaneous/GroupChatModal.jsx';

const MyChats = ({ fetchAgain }) => {
  const [loggedUser, setLoggedUser] = useState();
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('darkMode') === 'true'
  );

  const { user, selectedChat, setSelectedChat, chats, setChats } = ChatState();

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

  // Safely finds the other user object in a 1-on-1 chat
  const getSenderFull = (loggedUser, users) => {
    const currentUser = loggedUser || user;
    if (!currentUser || !Array.isArray(users) || users.length < 2) return null;
    return users.find((u) => u._id !== currentUser._id) || users.at(0);
  };

  const fetchChats = async () => {
    try {
      setLoading(true);
      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.get('/api/chats', config);
      setChats(data);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      toaster.create({
        title: 'Error occurred!',
        description:
          error.response?.data?.message || 'Failed to load the chats',
        type: 'error',
        duration: 5000,
        closable: true,
      });
    }
  };

  useEffect(() => {
    setLoggedUser(JSON.parse(localStorage.getItem('userInfo')));
    if (user?.token) {
      fetchChats();
    }
  }, [fetchAgain, user]);

  return (
    <Box
      display={{ base: selectedChat ? 'none' : 'flex', md: 'flex' }}
      flexDir="column"
      alignItems="center"
      p={3}
      bg={darkMode ? 'gray.800' : 'white'}
      color={darkMode ? 'white' : 'black'}
      w={{ base: '100%', md: '31%' }}
      borderRadius="lg"
      borderWidth="1px"
      borderColor={darkMode ? 'gray.600' : 'gray.200'}
    >
      {/* Header: My Chats + New Group Chat Button */}
      <Flex
        pb={3}
        px={3}
        fontSize={{ base: '24px', md: '26px' }}
        fontFamily="Work sans"
        w="100%"
        justifyContent="space-between"
        alignItems="center"
        bg={darkMode ? 'gray.800' : undefined}
        color={darkMode ? 'white' : 'black'}
      >
        <Text fontWeight="semibold" color={darkMode ? 'white' : 'black'}>
          My Chats
        </Text>
        <GroupChatModal>
          <Button
            display="flex"
            fontSize={{ base: '15px', md: '12px', lg: '15px' }}
            bg={darkMode ? 'gray.600' : '#28dbde'}
            color="white"
            _hover={{ bg: darkMode ? 'gray.500' : '#1e9b9d' }}
          >
            New Group Chat
            <i className="fa-solid fa-plus" style={{ marginLeft: '8px' }}></i>
          </Button>
        </GroupChatModal>
      </Flex>

      {/* Scrollable Chat List */}
      <Box
        display="flex"
        flexDir="column"
        p={3}
        bg={darkMode ? 'gray.800' : '#F8F8F8'}
        color={darkMode ? 'white' : undefined}
        w="100%"
        h="100%"
        borderRadius="lg"
        overflowY="hidden"
      >
        {loading ? (
          <Flex justify="center" align="center" h="100%">
            <Spinner size="lg" color={darkMode ? 'white' : '#4d58d4'} />
          </Flex>
        ) : chats && chats.length > 0 ? (
          <Stack overflowY="auto" w="100%" gap={2}>
            {chats.map((chat) => {
              const otherUser = !chat.isGroupChat
                ? getSenderFull(loggedUser, chat.users)
                : null;
              const isSelected = selectedChat?._id === chat._id;

              return (
                <Flex
                  key={chat._id}
                  onClick={() => setSelectedChat(chat)}
                  cursor="pointer"
                  bg={
                    darkMode
                      ? isSelected
                        ? 'gray.600'
                        : 'gray.700'
                      : isSelected
                      ? '#3bc0b7'
                      : '#E8E8E8'
                  }
                  color={darkMode ? 'white' : isSelected ? 'white' : 'black'}
                  _hover={{
                    bg: darkMode
                      ? isSelected
                        ? 'gray.600'
                        : 'gray.600'
                      : isSelected
                      ? '#3bc0b7'
                      : '#dcdcdc',
                  }}
                  px={3}
                  py={2}
                  borderRadius="lg"
                  alignItems="center"
                  gap={3}
                  transition="all 0.15s ease"
                >
                  {/* Profile Picture Avatar */}
                  <Avatar.Root size="sm">
                    <Avatar.Fallback
                      name={
                        !chat.isGroupChat ? otherUser?.name : chat.chatName
                      }
                    />
                    {!chat.isGroupChat && otherUser?.pic && (
                      <Avatar.Image src={otherUser.pic} />
                    )}
                  </Avatar.Root>

                  {/* Chat Name & Latest Message Preview */}
                  <Box overflow="hidden">
                    <Text
                      fontWeight="medium"
                      truncate
                      color={darkMode ? 'white' : undefined}
                    >
                      {!chat.isGroupChat ? otherUser?.name : chat.chatName}
                    </Text>
                    {chat.latestMessage && (
                      <Text
                        fontSize="xs"
                        opacity={0.85}
                        truncate
                        color={darkMode ? 'white' : undefined}
                      >
                        <b>{chat.latestMessage.sender?.name}: </b>
                        {chat.latestMessage.content}
                      </Text>
                    )}
                  </Box>
                </Flex>
              );
            })}
          </Stack>
        ) : (
          <Flex justify="center" align="center" h="100%">
            <Text color={darkMode ? 'white' : 'gray.500'}>
              No chats yet. Search a user to start!
            </Text>
          </Flex>
        )}
      </Box>
    </Box>
  );
};

export default MyChats;