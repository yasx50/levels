import {
  getUserSkills,
  getUsers,
  updateUser,
  type UserRecord,
} from '@/services/users';
import type {
  ProfileOverview,
  UpdateProfileFormData,
  UserProfile,
} from '@/types/profile';

export type ProfileService = {
  getCurrentUserProfile: (userId: string) => Promise<UserProfile | null>;
  getProfileOverview: (userId: string) => Promise<ProfileOverview>;
  getProfileById: (profileId: string) => Promise<UserProfile | null>;
  updateUserProfile: (
    userId: string,
    input: UpdateProfileFormData,
  ) => Promise<UserProfile>;
};

function formatUserType(userType: string) {
  return userType
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function mapUserToProfile(user: UserRecord): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    designation: formatUserType(user.userType),
    specialization: '',
    location: '',
    experienceLevel: '',
    bio: user.bio ?? '',
    interests: '',
  };
}

async function getProfileById(profileId: string): Promise<UserProfile | null> {
  const users = await getUsers();
  const user = users.find(({ id }) => id === profileId);
  return user ? mapUserToProfile(user) : null;
}

export const profileService: ProfileService = {
  async getCurrentUserProfile(userId) {
    return getProfileById(userId);
  },

  async getProfileOverview(userId) {
    const skills = await getUserSkills(userId);
    return {
      stats: {
        skills: skills.length,
        projects: null,
      },
    };
  },

  getProfileById,

  async updateUserProfile(userId, input) {
    // API integration placeholder: UpdateUserDto does not accept or return bio.
    const user = await updateUser(userId, {
      name: input.name.trim(),
      ...(input.email.trim() ? { email: input.email.trim() } : {}),
      ...(input.phone.trim() ? { phone: input.phone.trim() } : {}),
    });
    return mapUserToProfile(user);
  },
};
