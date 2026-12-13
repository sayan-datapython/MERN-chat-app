import React, { useState, useEffect } from 'react';
import {
  Dialog,
  Button,
  Input,
  VStack,
  Box,
  Flex,
  Text,
  Avatar,
  Spinner,
  Portal,
  CloseButton,
  Badge,
} from '@chakra-ui/react';
import axios from 'axios';
import { ChatState } from '@/context/chatProvider.jsx';
import { toaster } from '@/components/ui/toaster';

const GroupChatModal = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [groupChatName, setGroupChatName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResult, setSearchResult] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { user, chats, setChats, setSelectedChat } = ChatState();


  const handleAddUserKeyDown = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (!loading && searchResult?.length > 0) {
      handleGroup(searchResult.at(0));
      setSearch('');
      setSearchResult([]);
    }
  }
};

  // Live debounced user search as the user types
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

        setSearchResult(data);
        setLoading(false);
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

  // Add a user chip to selectedUsers
  const handleGroup = (userToAdd) => {
    if (selectedUsers.some((u) => u._id === userToAdd._id)) {
      toaster.create({
        title: 'User already added',
        type: 'warning',
        duration: 3000,
        closable: true,
      });
      return;
    }

    setSelectedUsers([userToAdd,...selectedUsers]);
  };

  // Remove a user chip from selectedUsers
  const handleDelete = (delUser) => {
    setSelectedUsers(selectedUsers.filter((sel) => sel._id !== delUser._id));
  };

  // Submit new group chat to backend
  const handleSubmit = async () => {
    if (!groupChatName.trim() || selectedUsers.length === 0) {
      toaster.create({
        title: 'Please fill all the fields',
        type: 'warning',
        duration: 4000,
        closable: true,
      });
      return;
    }

    if (selectedUsers.length < 2) {
      toaster.create({
        title: 'Select at least 2 users to create a group',
        type: 'warning',
        duration: 4000,
        closable: true,
      });
      return;
    }

    try {
      setSubmitting(true);
      const config = {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
      };

      // Note: Matches your '/api/chats/group' route
      const { data } = await axios.post(
        '/api/chats/group',
        {
          name: groupChatName.trim(),
          users: JSON.stringify(selectedUsers.map((u) => u._id)),
        },
        config
      );

      setChats([data, ...(chats || [])]);
      setSelectedChat(data);
      setSubmitting(false);
      resetAndClose();

      toaster.create({
        title: 'New Group Chat Created!',
        type: 'success',
        duration: 4000,
        closable: true,
      });
    } catch (error) {
      setSubmitting(false);
      toaster.create({
        title: 'Failed to create the chat!',
        description:
          error.response?.data?.message ||
          error.response?.data ||
          error.message,
        type: 'error',
        duration: 5000,
        closable: true,
      });
    }
  };

  const resetAndClose = () => {
    setOpen(false);
    setGroupChatName('');
    setSelectedUsers([]);
    setSearch('');
    setSearchResult([]);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(e) => {
        if (!e.open) {
          resetAndClose();
        } else {
          setOpen(true);
        }
      }}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      {/* Wraps your "New Group Chat" button passed as children */}
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content
            bg="white"
            color="black"
            maxW="md"
            p="4"
            borderRadius="lg"
            boxShadow="xl"
          >
            <Dialog.Header justifyContent="center">
              <Dialog.Title fontSize="2xl" fontFamily="Work sans" color="black">
                Create Group Chat
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.CloseTrigger asChild>
              <CloseButton
                size="sm"
                color="black"
                _hover={{ bg: 'gray.100' }}
                position="absolute"
                top="3"
                right="3"
              />
            </Dialog.CloseTrigger>

            <Dialog.Body>
              <VStack gap="3" align="stretch">
                {/* Group Name Input */}
                <Input
                  placeholder="Chat Name"
                  value={groupChatName}
                  onChange={(e) => setGroupChatName(e.target.value)}
                  color="black"
                  borderColor="gray.300"
                />

                {/* Search Users Input */}
                <Input
                  placeholder="Sesrch name to add in group..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleAddUserKeyDown}
                  color="black"
                  borderColor="gray.300"
                />

                {/* Selected User Badges */}
                {selectedUsers.length > 0 && (
                  <Flex w="100%" flexWrap="wrap" gap="2">
                    {selectedUsers.map((u) => (
                      <Badge
                        key={u._id}
                        px={2.5}
                        py={1}
                        borderRadius="lg"
                        bg="#76d9e6e7"
                        color="white"
                        fontSize="xs"
                        cursor="pointer"
                        display="flex"
                        alignItems="center"
                        gap="1.5"
                        onClick={() => handleDelete(u)}
                      >
                        {u.name}
                        <i className="fa-solid fa-xmark"></i>
                      </Badge>
                    ))}
                  </Flex>
                )}

                {/* Top 4 Live Search Results */}
                {loading ? (
                  <Flex justify="center" py="3">
                    <Spinner size="md" color="#4d58d4" />
                  </Flex>
                ) : (
                  <VStack gap="2" align="stretch" maxH="200px" overflowY="auto">
                    {searchResult?.slice(0, 4).map((searchedUser) => (
                      <Flex
                        key={searchedUser._id}
                        onClick={() => handleGroup(searchedUser)}
                        cursor="pointer"
                        bg="#E8E8E8"
                        _hover={{ bg: '#4d58d4', color: 'white' }}
                        w="100%"
                        alignItems="center"
                        color="black"
                        px={3}
                        py={2}
                        borderRadius="lg"
                        transition="all 0.15s ease"
                      >
                        <Avatar.Root size="sm" mr={2}>
                          <Avatar.Fallback name={searchedUser.name} />
                          <Avatar.Image src={searchedUser.pic} />
                        </Avatar.Root>
                        <Box>
                          <Text fontWeight="medium" fontSize="sm">
                            {searchedUser.name}
                          </Text>
                          <Text fontSize="xs">
                            <b>Email: </b>
                            {searchedUser.email}
                          </Text>
                        </Box>
                      </Flex>
                    ))}
                  </VStack>
                )}
              </VStack>
            </Dialog.Body>

            <Dialog.Footer justifyContent="flex-end" pt="3">
              <Button
                bg="#28dea7"
                color="white"
                _hover={{ bg: '#1ead82' }}
                onClick={handleSubmit}
                loading={submitting}
              >
                Create Chat
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};

export default GroupChatModal;