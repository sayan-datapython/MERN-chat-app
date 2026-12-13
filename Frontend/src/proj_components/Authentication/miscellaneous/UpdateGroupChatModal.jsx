import React, { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  IconButton,
  Input,
  Text,
  VStack,
  HStack,
  Avatar,
  Badge,
} from '@chakra-ui/react';
import axios from 'axios';
import { ChatState } from '@/context/chatProvider.jsx';
import { toaster } from '@/components/ui/toaster';

const UpdateGroupChatModal = ({ fetchAgain, setFetchAgain, fetchMessages, open, onOpenChange }) => {
  const [groupChatName, setGroupChatName] = useState('');
  const [search, setSearch] = useState('');
  const [searchResult, setSearchResult] = useState([]);
  const [loading, setLoading] = useState(false);
  const [renameLoading, setRenameLoading] = useState(false);

  const { selectedChat, setSelectedChat, user } = ChatState();

  if (!open) return null;

  // Handle renaming group
  const handleRename = async () => {
    if (!groupChatName.trim()) return;

    try {
      setRenameLoading(true);
      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.put(
        '/api/chat/rename',
        {
          chatId: selectedChat._id,
          chatName: groupChatName,
        },
        config
      );

      setSelectedChat(data);
      setFetchAgain(!fetchAgain);
      setRenameLoading(false);
      toaster.create({
        title: 'Group renamed successfully!',
        type: 'success',
        duration: 3000,
      });
    } catch (error) {
      toaster.create({
        title: 'Failed to rename group',
        description: error.response?.data?.message || 'Error occurred',
        type: 'error',
        duration: 4000,
      });
      setRenameLoading(false);
    }
    setGroupChatName('');
  };

  // Remove a user from the group
  const handleRemove = async (user1) => {
    if (selectedChat.groupAdmin._id !== user._id && user1._id !== user._id) {
      toaster.create({
        title: 'Only admins can remove someone!',
        type: 'error',
        duration: 3000,
      });
      return;
    }

    try {
      setLoading(true);
      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      const { data } = await axios.put(
        '/api/chat/groupremove',
        {
          chatId: selectedChat._id,
          userId: user1._id,
        },
        config
      );

      user1._id === user._id ? setSelectedChat(null) : setSelectedChat(data);
      setFetchAgain(!fetchAgain);
      if (fetchMessages) fetchMessages();
      setLoading(false);
    } catch (error) {
      toaster.create({
        title: 'Failed to remove user',
        description: error.response?.data?.message || 'Error occurred',
        type: 'error',
        duration: 4000,
      });
      setLoading(false);
    }
  };

  return (
    <Box
      position="fixed"
      top="0"
      left="0"
      w="100vw"
      h="100vh"
      bg="blackAlpha.600"
      display="flex"
      alignItems="center"
      justifyContent="center"
      zIndex={1000}
      onClick={() => onOpenChange({ open: false })}
    >
      <Box
        bg="white"
        w={{ base: '90%', md: '450px' }}
        p={6}
        borderRadius="lg"
        boxShadow="xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <Flex justifyContent="space-between" alignItems="center" mb={4}>
          <Text fontSize="22px" fontWeight="bold" fontFamily="Work sans">
            {selectedChat.chatName}
          </Text>
          <IconButton
            aria-label="Close modal"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange({ open: false })}
          >
            <i className="fa-solid fa-xmark"></i>
          </IconButton>
        </Flex>

        {/* Members List */}
        <Box mb={4}>
          <Text fontSize="sm" fontWeight="semibold" mb={2} color="gray.600">
            Group Members ({selectedChat.users.length}):
          </Text>
          <Flex flexWrap="wrap" gap={2} maxH="150px" overflowY="auto" p={1}>
            {selectedChat.users.map((u) => (
              <Badge
                key={u._id}
                px={3}
                py={1}
                borderRadius="full"
                variant="solid"
                colorScheme="teal"
                display="flex"
                alignItems="center"
                gap={2}
              >
                {u.name}
                {selectedChat.groupAdmin._id === u._id && (
                  <Text as="span" fontSize="xs" color="yellow.200">(Admin)</Text>
                )}
                {selectedChat.groupAdmin._id === user._id && u._id !== user._id && (
                  <Box
                    as="i"
                    className="fa-solid fa-xmark"
                    cursor="pointer"
                    onClick={() => handleRemove(u)}
                  />
                )}
              </Badge>
            ))}
          </Flex>
        </Box>

        {/* Rename Group Form */}
        <VStack spacing={3} align="stretch" mb={4}>
          <Input
            placeholder="Chat Name"
            value={groupChatName}
            onChange={(e) => setGroupChatName(e.target.value)}
          />
          <Button
            bg="teal.500"
            color="white"
            _hover={{ bg: 'teal.600' }}
            isLoading={renameLoading}
            onClick={handleRename}
          >
            Update Group Name
          </Button>
        </VStack>

        {/* Leave Group Button */}
        <Button
          w="100%"
          colorScheme="red"
          variant="outline"
          onClick={() => handleRemove(user)}
        >
          Leave Group
        </Button>
      </Box>
    </Box>
  );
};

export default UpdateGroupChatModal;