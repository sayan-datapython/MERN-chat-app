import React from 'react'
import { Button } from "@chakra-ui/react"
import HomePage from './pages/HomePage.jsx'
import ChatPage from './pages/ChatPage.jsx'
import {Routes, Route} from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster';

const App = () => {

 
  return (
    <div className='App'>
      <Toaster/>  {/*for using the toaster functionality*/}
      <Routes>
       <Route path="/" element={<HomePage/>}></Route>
       <Route path="/chats" element={<ChatPage/>}></Route>
     </Routes>
    </div>
  )
}

export default App