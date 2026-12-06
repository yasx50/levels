import { requestApi } from '@/services/api';
import { getUserSkills, type UserImageInput } from '@/services/users';
import type {
  ProfileOverview,
  UpdateProfileFormData,
  ProfileVisibilityEnum,
  UserAccountType,
  UserProfile,
} from '@/types/profile';

type CompleteProfileResponse = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  userType?: UserAccountType;
  bio?: string | null;
  field?: string | null;
  role?: string | null;
  location?: string | null;
  locationVisible?: boolean;
  availability?: string | null;
  profileVisibility?: ProfileVisibilityEnum;
  levelNumber?: number;
};

export type ProfileService = {
  getCurrentUserProfile: (userId: string) => Promise<UserProfile | null>;
  getProfileOverview: (userId: string) => Promise<ProfileOverview>;
  getProfileById: (profileId: string) => Promise<UserProfile | null>;
  updateCurrentProfile: (input: UpdateProfileFormData) => Promise<UserProfile>;
};

function formatUserType(userType: string | undefined) {
  return userType
    ? userType
        .toLowerCase()
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : '';
}

function mapCompleteProfile(user: CompleteProfileResponse): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl ?? null,
    designation: user.role?.trim() || formatUserType(user.userType),
    specialization: user.field?.trim() || '',
    location: user.location?.trim() || '',
    experienceLevel: user.levelNumber ? `SEN · Level ${user.levelNumber}` : '',
    bio: user.bio ?? '',
    interests: '',
    role: user.role ?? '',
    field: user.field ?? '',
    locationVisible: user.locationVisible ?? true,
    availability: user.availability ?? '',
    userType: user.userType ?? 'STUDENT',
    profileVisibility: user.profileVisibility ?? 'PUBLIC',
  };
}

async function getProfileById(profileId: string): Promise<UserProfile | null> {
  void profileId;
  return null;
}

async function toImageBlob(image: UserImageInput) {
  if (image.file) return image.file;
  const response = await fetch(image.uri);
  if (!response.ok) {
    throw new Error('The selected profile picture could not be uploaded.');
  }
  return response.blob();
}

export class ProfileUpdateError extends Error {
  constructor(
    readonly failedFields: string[],
  ) {
    super(`These updates could not be saved: ${failedFields.join(', ')}.`);
    this.name = 'ProfileUpdateError';
  }
}

export const profileService: ProfileService = {
  async getCurrentUserProfile() {
    const user = await requestApi<CompleteProfileResponse>(
      '/api/users/me/profile',
    );
    return mapCompleteProfile(user);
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

  async updateCurrentProfile(input) {
    const operations: Array<{ label: string; run: () => Promise<unknown> }> = [];

    if (input.name !== undefined || input.userType !== undefined || input.avatarUrl !== undefined) {
      const body: Record<string, unknown> = {};
      if (input.name !== undefined) body.name = input.name;
      if (input.userType !== undefined) body.userType = input.userType;
      if (input.avatarUrl !== undefined) body.avatarUrl = input.avatarUrl;
      operations.push({
        label: input.avatarUrl !== undefined ? 'Profile photo and basic details' : 'Name and account type',
        run: () => requestApi<CompleteProfileResponse>('/api/users/me/profile', {
          method: 'PATCH',
          body,
        }),
      });
    }

    if (input.image) {
      operations.push({
        label: 'Profile photo',
        run: async () => {
          const formData = new FormData();
          const blob = await toImageBlob(input.image as UserImageInput);
          formData.append('image', blob, input.image?.name ?? 'profile-picture.jpg');
          return requestApi<CompleteProfileResponse>('/api/users/me/profile', {
            method: 'PATCH',
            body: formData,
          });
        },
      });
    }

    if (input.bio !== undefined) {
      operations.push({
        label: 'Bio',
        run: () => requestApi<unknown>('/api/users/me/profile/bio', {
          method: 'PATCH',
          body: { bio: input.bio },
        }),
      });
    }
    if (input.profileVisibility !== undefined) {
      operations.push({
        label: 'Profile visibility',
        run: () => requestApi<unknown>('/api/users/me/profile/visibility', {
          method: 'PATCH',
          body: { profileVisibility: input.profileVisibility },
        }),
      });
    }
    if (input.location !== undefined || input.locationVisible !== undefined) {
      const body: Record<string, unknown> = {};
      if (input.location !== undefined) body.location = input.location;
      if (input.locationVisible !== undefined) body.locationVisible = input.locationVisible;
      operations.push({
        label: 'Location',
        run: () => requestApi<unknown>('/api/users/me/profile/location', {
          method: 'PATCH',
          body,
        }),
      });
    }
    if (input.availability !== undefined) {
      operations.push({
        label: 'Availability',
        run: () => requestApi<unknown>('/api/users/me/profile/availability', {
          method: 'PATCH',
          body: { availability: input.availability },
        }),
      });
    }
    if (input.role !== undefined || input.field !== undefined) {
      const body: Record<string, unknown> = {};
      if (input.role !== undefined) body.role = input.role;
      if (input.field !== undefined) body.field = input.field;
      operations.push({
        label: 'Professional identity',
        run: () => requestApi<unknown>('/api/users/me/profile/professional', {
          method: 'PATCH',
          body,
        }),
      });
    }

    const results = await Promise.allSettled(operations.map((operation) => operation.run()));
    const failedFields = operations
      .filter((_, index) => results[index]?.status === 'rejected')
      .map((operation) => operation.label);

    const profile = await requestApi<CompleteProfileResponse>('/api/users/me/profile');
    if (failedFields.length) throw new ProfileUpdateError(failedFields);
    return mapCompleteProfile(profile);
  },
};
