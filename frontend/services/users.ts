import { requestApi } from '@/services/api';

export type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  image?: {
    uri: string;
    name: string;
    type: string;
    file?: Blob;
  };
};

export type CreatedUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  userType: string;
  avatarUrl: string | null;
  createdAt: string;
};

export async function createUser(input: CreateUserInput): Promise<CreatedUser> {
  const { image, ...userData } = input;

  if (!image) {
    return requestApi<CreatedUser>('/api/users', {
      method: 'POST',
      body: userData,
    });
  }

  const formData = new FormData();
  formData.append('name', userData.name);
  formData.append('email', userData.email);
  formData.append('password', userData.password);
  if (userData.phone) {
    formData.append('phone', userData.phone);
  }

  let imageBlob = image.file;
  if (!imageBlob) {
    const imageResponse = await fetch(image.uri);
    if (!imageResponse.ok) {
      throw new Error('The selected profile picture could not be uploaded.');
    }
    imageBlob = await imageResponse.blob();
  }
  formData.append('image', imageBlob, image.name);

  return requestApi<CreatedUser>('/api/users', {
    method: 'POST',
    body: formData,
  });
}
