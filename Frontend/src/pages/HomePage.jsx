import React, { useEffect } from 'react'
import '../App.css'
import { Box, Container, Tabs, Text } from '@chakra-ui/react'
import Login from '@/proj_components/Authentication/Login.jsx'
import SignUp from '@/proj_components/Authentication/SignUp'
import { useNavigate } from 'react-router-dom'

const HomePage = () => {
    const navigate = useNavigate()
    
     //if the user is already loged in, redirect the user to the chat page
     useEffect(() => {
      const user = JSON.parse(localStorage.getItem('userInfo'))
       if(user) navigate('/chats')
    }, [navigate])
    
  return (
    <Container maxW='xl' centerContent>
        <Box 
        display="flex"
        justifyContent="center"
        p={3}
        w="100%"
        m="40px 0 15px 0"
        backgroundColor="white"
        color="black"
        borderRadius="lg"
        borderWidth="1px"
        >
           <Text fontSize="4xl">Talk-A-Tive</Text>
        </Box>
        <Box bg="white" w="100%" p={4} borderRadius="lg" borderWidth="1px">
            <Tabs.Root
      defaultValue="login"
      variant="plain"
      css={{
        "--tabs-indicator-bg": "colors.gray.subtle",
        "--tabs-indicator-shadow": "shadows.xs",
        "--tabs-trigger-radius": "radii.full",
      }}
    >
      <Tabs.List mb="1em" w="100%">
        <Tabs.Trigger value="login" w="50%" display="flex" justifyContent="center">Login</Tabs.Trigger>
        <Tabs.Trigger value="signUp" w="50%" display="flex" justifyContent="center">Sign Up</Tabs.Trigger>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Content value="login">
        <Login/>
        </Tabs.Content>
      <Tabs.Content value="signUp">
        <SignUp/>
        </Tabs.Content>
    </Tabs.Root>
        </Box>
    </Container>
  )
}

export default HomePage