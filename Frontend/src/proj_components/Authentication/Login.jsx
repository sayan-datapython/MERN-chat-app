import {VStack,Field,Input, InputGroup, Button} from '@chakra-ui/react'
import { useState } from 'react'
import React from 'react'
import { toaster } from '@/components/ui/toaster';
import {useNavigate} from 'react-router-dom'
import axios from 'axios'

const Login = () => {
    const [show, setShow] = useState(false)
    const [email, setEmail] = useState();
    const [password, setPassword] = useState();
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const handleClick = ()=> setShow(!show)


    const submitHandler = async ()=>{
       setLoading(true)
       if(!email || !password){
          toaster.create({
              title: 'Please fill all the Fields',
              type: 'warning',
              duration: 4000,
              closable: true,
            });
            setLoading(false)
            return;
       }

       try {
        const config = {
            headers: {"content-type":"application/json"},
        }

        const {data} = await axios.post('api/user/login',{email,password},config)

        toaster.create({
              title: 'Login Successfull',
              type: 'success',
              duration: 4000,
              closable: true,
            });
            localStorage.setItem("userInfo",JSON.stringify(data))
            setLoading(false)
            navigate('/chats')
       } catch (error) {
          toaster.create({
              title: 'Error occured!',
              description: error.response.data.message,
              type: 'error',
              duration: 4000,
              closable: true,
            });
            setLoading(false)
       }
    }
  return (
    <>
    <VStack spacing="5px">
        <Field.Root required>
      <Field.Label>
        Email
        <Field.RequiredIndicator />
      </Field.Label>
      <Input value={email} placeholder="Enter your Email" onChange={(e)=>setEmail(e.target.value)}/> 

      <Field.Label>
        Password
        <Field.RequiredIndicator />
      </Field.Label>
      <InputGroup size="md" endElement={<Button h="1.75rem" onClick={handleClick}>{show? "Hide":"show"}</Button>}>
      <Input value={password} type={show? "text":"password"} placeholder="Enter password" onChange={(e)=>setPassword(e.target.value)}/> 
      </InputGroup>

    </Field.Root>

    <Button
      backgroundColor="#4d58d4"
      color="white"
      width="100%"
      style={{marginTop : 15}}
      onClick={submitHandler}
      loading={loading}
      >
        Login
      </Button>

      <Button
      backgroundColor="#de3b29"
      color="white"
      width="100%"
      style={{marginTop : 5}}
      onClick={()=>{setEmail("guest@example.com");
                    setPassword("123456");
                    
      }}
      >
        Get Guest User Credentials
      </Button>

    </VStack>
    </>
  )
}

export default Login