import {
  Dialog,
  Button,
  IconButton,
  Image,
  Text,
  Portal,
  CloseButton,
  VStack,
} from '@chakra-ui/react';
import React from 'react';

const ProfileModal = ({ user, children, open, onOpenChange }) => {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={onOpenChange}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      {/* Only render Trigger if children or default eye icon is needed (uncontrolled mode) */}
      {open === undefined && (
        <Dialog.Trigger asChild>
          {children ? (
            children
          ) : (
            <IconButton
              aria-label="View Profile"
              variant="ghost"
              size="md"
              display={{ base: 'flex' }}
            >
              <i className="fa-solid fa-eye"></i>
            </IconButton>
          )}
        </Dialog.Trigger>
      )}

      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxW="lg" textAlign="center" p="4" bg="white" color="black">
            <Dialog.Header justifyContent="center">
              <Dialog.Title fontSize="3xl" fontFamily="Work sans">
                {user?.name}
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" position="absolute" top="3" right="3" />
            </Dialog.CloseTrigger>

            <Dialog.Body>
              <VStack gap="4" py="4">
                <Image
                  borderRadius="full"
                  boxSize="150px"
                  src={user?.pic}
                  alt={user?.name}
                  objectFit="cover"
                />
                <Text fontSize={{ base: 'xl', md: '2xl' }} fontFamily="Work sans">
                  Email: {user?.email}
                </Text>
              </VStack>
            </Dialog.Body>

            <Dialog.Footer justifyContent="center">
              <Dialog.ActionTrigger asChild>
                <Button colorPalette="blue" mr={3}>
                  Close
                </Button>
              </Dialog.ActionTrigger>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};

export default ProfileModal;
