import { VStack, Field, Input, InputGroup, Button } from '@chakra-ui/react';
import { useState } from 'react';
import {useNavigate} from 'react-router-dom'
import axios from 'axios'
import { toaster } from '@/components/ui/toaster';

const SignUp = () => {
  const [show, setShow] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmpassword, setConfirmpassword] = useState('');
  const [pic, setPic] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate()

  const handleClick = () => setShow(!show);

  const postDetails = (pics) => {
    setLoading(true);

    if (!pics) {
      toaster.create({
        title: 'Please select an image',
        type: 'warning',
        duration: 5000,
        closable: true,
      });
      setLoading(false);
      return;
    }

    if (pics.type === 'image/jpeg' || pics.type === 'image/png') {
      const data = new FormData();
      data.append('file', pics);
      data.append('upload_preset', 'chat-app');
      data.append('cloud_name', 'tnrvpapi');

      fetch('https://api.cloudinary.com/v1_1/tnrvpapi/image/upload', {
        method: 'post',
        body: data,
      })
        .then((res) => res.json())
        .then((data) => {
          console.log('Cloudinary Full Response:', data);

          if (data.secure_url) {
            console.log('Uploaded Image URL:', data.secure_url);
            setPic(data.secure_url);
            setLoading(false);
            toaster.create({
              title: 'Profile picture uploaded!',
              type: 'success',
              duration: 4000,
              closable: true,
            });
          } else {
            setLoading(false);
            toaster.create({
              title: 'Upload failed',
              description: data.error?.message || 'Cloudinary did not return a URL',
              type: 'error',
              duration: 5000,
              closable: true,
            });
          }
        })
        .catch((err) => {
          console.log('Fetch Error:', err);
          setLoading(false);
          toaster.create({
            title: 'Network error during upload',
            type: 'error',
            duration: 5000,
            closable: true,
          });
        });
    } else {
      toaster.create({
        title: 'Please select a JPEG or PNG image',
        type: 'warning',
        duration: 5000,
        closable: true,
      });
      setLoading(false);
      return;
    }
  };

    const submitHandler = async () => {
    setLoading(true);

    // 1. Removed '!pic' so uploading a photo is optional (allows default pic)
    if (!name || !email || !password || !confirmpassword) {
      toaster.create({
        title: 'Please fill all the fields',
        type: 'warning',
        duration: 5000,
        closable: true,
      });
      setLoading(false);
      return;
    }

    if (password !== confirmpassword) {
      toaster.create({
        title: 'Passwords do not match',
        type: 'warning',
        duration: 5000,
        closable: true,
      });
      setLoading(false);
      return;
    }

    try {
      const config = {
        headers: {
          'Content-Type': 'application/json',
        },
      };

      // 2. Added 'await' and passed 'pic: pic || undefined' so default pic works
      const { data } = await axios.post(
        '/api/user',
        { name, email, password, pic: pic || undefined },
        config
      );

      toaster.create({
        title: 'Registration is successful',
        type: 'success',
        duration: 5000,
        closable: true,
      });

      // 3. Fixed casing to 'userInfo' to match chatProvider.jsx
      localStorage.setItem('userInfo', JSON.stringify(data));
      setLoading(false);

      // 4. Added leading '/' to route path
      navigate('/chats');
    } catch (error) {
      toaster.create({
        title: 'Error occurred!',
        description: error.response?.data?.message || 'Something went wrong',
        type: 'error',
        duration: 5000,
        closable: true,
      });
      setLoading(false);
    }
  };

  return (
    <VStack gap="12px">
      <Field.Root required>
        <Field.Label>
          Name <Field.RequiredIndicator />
        </Field.Label>
        <Input
          placeholder="Enter your name"
          onChange={(e) => setName(e.target.value)}
        />
      </Field.Root>

      <Field.Root required>
        <Field.Label>
          Email <Field.RequiredIndicator />
        </Field.Label>
        <Input
          type="email"
          placeholder="Enter your email"
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field.Root>

      <Field.Root required>
        <Field.Label>
          Password <Field.RequiredIndicator />
        </Field.Label>
        <InputGroup
          size="md"
          endElement={
            <Button h="1.75rem" size="sm" onClick={handleClick}>
              {show ? 'Hide' : 'Show'}
            </Button>
          }
        >
          <Input
            type={show ? 'text' : 'password'}
            placeholder="Enter password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </InputGroup>
      </Field.Root>

      <Field.Root required>
        <Field.Label>
          Confirm password <Field.RequiredIndicator />
        </Field.Label>
        <InputGroup
          size="md"
          endElement={
            <Button h="1.75rem" size="sm" onClick={handleClick}>
              {show ? 'Hide' : 'Show'}
            </Button>
          }
        >
          <Input
            type={show ? 'text' : 'password'}
            placeholder="Confirm password"
            onChange={(e) => setConfirmpassword(e.target.value)}
          />
        </InputGroup>
      </Field.Root>

      <Field.Root>
        <Field.Label>Upload profile picture</Field.Label>
        <Input
          type="file"
          p={1.5}
          accept="image/*"
          onChange={(e) => postDetails(e.target.files[0])}
        />
      </Field.Root>

      <Button
        backgroundColor="#4d58d4"
        color="white"
        width="100%"
        mt="15px"
        onClick={submitHandler}
        loading={loading}
      >
        Sign Up
      </Button>
    </VStack>
  );
};

export default SignUp;
