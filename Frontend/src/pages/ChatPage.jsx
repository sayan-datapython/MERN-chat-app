import React, { useEffect, useState} from 'react'
import axios from 'axios'
import { ChatState } from '@/context/chatProvider.jsx'
import { Box } from '@chakra-ui/react'
import SideDraw from '@/proj_components/Authentication/miscellaneous/SideDraw.jsx'
import MyChats from '@/proj_components/Authentication/MyChats.jsx'
import ChatBox from '@/proj_components/Authentication/ChatBox.jsx'

const ChatPage = () => {
 const {user} = ChatState()
 const [fetchAgain, setFetchAgain] = useState(false);

return (
    <>
      <div style={{width: "100%"}}>
        {user && <SideDraw/>}
        <Box
          display="flex"
          justifyContent="space-between"
          w="100%"
          h="91.5vh"
          p="10px"
        >
            {user && <MyChats/>}
            {user && <ChatBox fetchAgain={fetchAgain} setFetchAgain={setFetchAgain} />}
        </Box>
      </div>
    </>
  )
}

export default ChatPage