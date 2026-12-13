import {
  Box,
  Button,
  Menu,
  IconButton,
  Portal,
  Text,
  Avatar,
  Flex,
  Drawer,
  Input,
  CloseButton,
  Spinner,
} from '@chakra-ui/react';
import { Tooltip } from '@/components/ui/tooltip';
import { toaster } from '@/components/ui/toaster';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { ChatState } from '@/context/chatProvider.jsx';
import ProfileModal from './ProfileModal.jsx';

const ENDPOINT = 'http://localhost:3000';

const SideDraw = () => {
  const [search, setSearch] = useState('');
  const [searchResult, setSearchResult] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  const { user, setUser, setSelectedChat, chats, setChats } = ChatState();
  const navigate = useNavigate();

  // Sync dark mode state with document.body, documentElement & localStorage
  useEffect(() => {
    localStorage.setItem('darkMode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
      document.body.style.backgroundColor = '#1a202c'; // gray.800
      document.body.style.color = '#ffffff'; // white
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
      document.body.style.backgroundColor = '#ffffff';
      document.body.style.color = '#1a202c';
    }
    document.body.style.transition =
      'background-color 0.2s ease, color 0.2s ease';
  }, [darkMode]);

  // Listen for real-time online user IDs from Socket.io
  useEffect(() => {
    if (!user?._id) return;

    const socket = io(ENDPOINT);
    socket.emit('setup', user);
    socket.on('online users', (userIds) => {
      setOnlineUsers(Array.isArray(userIds) ? userIds.map(String) : []);
    });

    return () => {
      socket.off('online users');
      socket.disconnect();
    };
  }, [user]);

  const logoutHandler = () => {
    localStorage.removeItem('userInfo');
    setUser(null);
    navigate('/');
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!loading && searchResult?.length > 0) {
        accessChat(searchResult.at(0)._id);
      }
    }
  };

  // Live search as soon as the user types (debounced by 300ms)
  useEffect(() => {
    if (!search.trim()) {
      setSearchResult([]);
      setLoading(false);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        setLoading(true);
        const config = {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        };

        const { data } = await axios.get(
          `/api/user?search=${encodeURIComponent(search.trim())}`,
          config
        );

        setLoading(false);
        setSearchResult(data);
      } catch (error) {
        setLoading(false);
        toaster.create({
          title: 'Error occurred!',
          description:
            error.response?.data?.message || 'Failed to load search results',
          type: 'error',
          duration: 4000,
          closable: true,
        });
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [search, user?.token]);

  // Start or open a 1-on-1 chat when clicking a searched user
  const getExistingChat = (userId) => {
    return chats?.find(
      (c) => !c.isGroupChat && c.users?.some((u) => u._id === userId)
    );
  };

  const accessChat = async (userId) => {
    const existingChat = getExistingChat(userId);
    if (existingChat) {
      setSelectedChat(existingChat);
      setIsDrawerOpen(false);
      setSearch('');
      setSearchResult([]);
      return;
    }

    if (loadingChat) return;

    try {
      setLoadingChat(true);
      const config = {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.post('/api/chats', { userId }, config);

      if (!chats?.find((c) => c._id === data._id)) {
        setChats([data, ...(chats || [])]);
      }

      setSelectedChat(data);
      setLoadingChat(false);
      setIsDrawerOpen(false);
      setSearch('');
      setSearchResult([]);
    } catch (error) {
      setLoadingChat(false);
      toaster.create({
        title: 'Error fetching the chat',
        description: error.response?.data?.message || error.message,
        type: 'error',
        duration: 4000,
        closable: true,
      });
    }
  };

  return (
    <>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        bg={darkMode ? 'gray.800' : '#7d918d'}
        color="white"
        w="100%"
        p="5px 10px"
        borderColor={darkMode ? 'gray.600' : 'white'}
        borderWidth="1px"
        transition="background-color 0.2s ease"
      >
        {/* Left: Search User Button */}
        <Tooltip
          content="Search users to chat"
          showArrow
          positioning={{ placement: 'bottom-end' }}
        >
          <Button
            variant="ghost"
            color="white"
            _hover={{ bg: darkMode ? 'gray.700' : 'whiteAlpha.200' }}
            onClick={() => setIsDrawerOpen(true)}
          >
            <i className="fa-solid fa-magnifying-glass"></i>
            <Text display={{ base: 'none', md: 'flex' }} px="4px" color="white">
              Search User
            </Text>
          </Button>
        </Tooltip>

        {/* Center: App Title */}
        <Text fontSize="2xl" color="white" fontWeight="bold">
          Talk-A-Tive
        </Text>

        {/* Right: Dark Mode Toggle Button, Notifications & User Profile Menu */}
        <Flex alignItems="center" gap="2">
          <Button
            size="sm"
            variant="outline"
            color="white"
            borderColor={darkMode ? 'gray.500' : 'whiteAlpha.600'}
            bg={darkMode ? 'gray.700' : 'blackAlpha.200'}
            _hover={{ bg: darkMode ? 'gray.600' : 'whiteAlpha.300' }}
            onClick={() => setDarkMode((prev) => !prev)}
          >
            {darkMode ? 'Enable Light Mode' : 'Enable Dark mode'}
          </Button>

          <Menu.Root>
            <Menu.Trigger asChild>
              <IconButton
                aria-label="Notifications"
                variant="ghost"
                size="md"
                color="white"
                _hover={{ bg: darkMode ? 'gray.700' : 'whiteAlpha.200' }}
              >
                <i className="fa-solid fa-bell"></i>
              </IconButton>
            </Menu.Trigger>
            <Portal>
              <Menu.Positioner>
                <Menu.Content
                  bg={darkMode ? 'gray.700' : 'black'}
                  color="white"
                >
                  <Menu.Item value="no-notifications" color="white">
                    No New Messages
                  </Menu.Item>
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>

          <Menu.Root>
            <Menu.Trigger asChild>
              <Button
                variant="ghost"
                p="1"
                color="white"
                _hover={{ bg: darkMode ? 'gray.700' : 'whiteAlpha.200' }}
              >
                <Avatar.Root size="sm" cursor="pointer">
                  <Avatar.Fallback name={user?.name} />
                  <Avatar.Image src={user?.pic} />
                </Avatar.Root>
                <i
                  className="fa-solid fa-chevron-down"
                  style={{ marginLeft: '6px', fontSize: '12px' }}
                ></i>
              </Button>
            </Menu.Trigger>
            <Portal>
              <Menu.Positioner>
                <Menu.Content
                  bg={darkMode ? 'gray.800' : 'white'}
                  color={darkMode ? 'white' : 'black'}
                >
                  <Menu.Item
                    value="my-profile"
                    color={darkMode ? 'white' : 'black'}
                    cursor="pointer"
                    _highlighted={{
                      bg: darkMode ? 'gray.700' : 'gray.100',
                      color: darkMode ? 'white' : 'black',
                    }}
                    onClick={() => setIsProfileOpen(true)}
                  >
                    My Profile
                  </Menu.Item>
                  <Menu.Separator />
                  <Menu.Item
                    value="logout"
                    color="red.500"
                    cursor="pointer"
                    onClick={logoutHandler}
                  >
                    Logout
                  </Menu.Item>
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>
        </Flex>
      </Box>

      {/* Left Search Drawer (Chakra UI v3) */}
      <Drawer.Root
        open={isDrawerOpen}
        onOpenChange={(e) => {
          setIsDrawerOpen(e.open);
          if (!e.open) {
            setSearch('');
            setSearchResult([]);
          }
        }}
        placement="start"
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content
              bg={darkMode ? 'gray.800' : 'white'}
              color={darkMode ? 'white' : 'black'}
            >
              <Drawer.Header borderBottomWidth="1px" borderColor={darkMode ? 'gray.600' : 'gray.200'}>
                <Drawer.Title color={darkMode ? 'white' : 'black'}>
                  Search Users
                </Drawer.Title>
              </Drawer.Header>

              <Drawer.CloseTrigger asChild>
                <CloseButton
                  size="sm"
                  color={darkMode ? 'white' : 'black'}
                  _hover={{ bg: 'red', color: 'white' }}
                />
              </Drawer.CloseTrigger>

              <Drawer.Body pt="4" bg={darkMode ? 'gray.800' : 'white'} color={darkMode ? 'white' : 'black'}>
                <Box pb="4">
                  <Input
                    placeholder="Type a name or email to search..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    color={darkMode ? 'white' : 'black'}
                    bg={darkMode ? 'gray.700' : 'white'}
                    borderColor={darkMode ? 'gray.500' : 'gray.300'}
                    _placeholder={{ color: darkMode ? 'gray.300' : 'gray.500' }}
                    autoFocus
                  />
                </Box>

                {loading ? (
                  <Flex justify="center" py="6">
                    <Spinner size="md" color="#40b3a0" />
                  </Flex>
                ) : searchResult?.length > 0 ? (
                  searchResult.map((searchedUser) => {
                    const isOnline = onlineUsers.includes(
                      String(searchedUser._id)
                    );

                    return (
                      <Box
                        key={searchedUser._id}
                        onClick={() => accessChat(searchedUser._id)}
                        cursor="pointer"
                        bg={darkMode ? 'gray.700' : '#E8E8E8'}
                        _hover={{
                          background: darkMode ? 'gray.600' : '#40b3a0',
                          color: 'white',
                        }}
                        w="100%"
                        display="flex"
                        alignItems="center"
                        color={darkMode ? 'white' : 'black'}
                        px={3}
                        py={2}
                        mb={2}
                        borderRadius="lg"
                        transition="all 0.15s ease"
                      >
                        <Avatar.Root size="sm" mr={2}>
                          <Avatar.Fallback name={searchedUser.name} />
                          <Avatar.Image src={searchedUser.pic} />
                        </Avatar.Root>
                        <Box>
                          <Flex alignItems="center" gap={2}>
                            <Text
                              fontWeight="medium"
                              color={darkMode ? 'white' : 'black'}
                            >
                              {searchedUser.name}
                            </Text>
                            <Text
                              as="span"
                              fontSize="xs"
                              fontWeight="semibold"
                              px={2}
                              py={0.5}
                              borderRadius="full"
                              bg={
                                isOnline
                                  ? darkMode
                                    ? 'gray.600'
                                    : 'green.100'
                                  : darkMode
                                  ? 'gray.800'
                                  : 'gray.200'
                              }
                              color={
                                isOnline
                                  ? darkMode
                                    ? 'white'
                                    : 'green.700'
                                  : darkMode
                                  ? 'gray.200'
                                  : 'gray.600'
                              }
                            >
                              {isOnline ? 'Online' : 'offline'}
                            </Text>
                          </Flex>
                          <Text
                            fontSize="xs"
                            color={darkMode ? 'white' : 'black'}
                          >
                            <b>Email: </b>
                            {searchedUser.email}
                          </Text>
                        </Box>
                      </Box>
                    );
                  })
                ) : (
                  search.trim() && (
                    <Text
                      textAlign="center"
                      color={darkMode ? 'white' : 'gray.500'}
                      py="4"
                    >
                      No user found matching "{search.trim()}"
                    </Text>
                  )
                )}

                {loadingChat && (
                  <Flex justify="center" mt="2">
                    <Spinner size="sm" />
                  </Flex>
                )}
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>

      {/* Profile Modal */}
      <ProfileModal
        user={user}
        open={isProfileOpen}
        onOpenChange={(e) => setIsProfileOpen(e.open)}
      />
    </>
  );
};

export default SideDraw;