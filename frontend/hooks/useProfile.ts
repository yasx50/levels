import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { profileService } from '@/services/profile';
import { getPublicUserProfile, getMyLevelProgress } from '@/services/users';
import type { UpdateProfileFormData, UserProfile } from '@/types/profile';

export const profileKeys = {
  all: ['profile'] as const,
  current: (userId: string) => [...profileKeys.all, 'current', userId] as const,
  overview: (userId: string) => [...profileKeys.all, 'overview', userId] as const,
  level: (userId: string) => [...profileKeys.all, 'level', userId] as const,
  detail: (profileId: string) => [...profileKeys.all, 'detail', profileId] as const,
};

export function useProfile() {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: profileKeys.current(userId),
    queryFn: () => profileService.getCurrentUserProfile(userId),
    enabled: Boolean(userId),
  });
}

export function useProfileOverview(userId: string) {
  return useQuery({
    queryKey: profileKeys.overview(userId),
    queryFn: () => profileService.getProfileOverview(userId),
    enabled: Boolean(userId),
  });
}

export function useProfileLevel(userId: string) {
  return useQuery({
    queryKey: profileKeys.level(userId),
    queryFn: () => getMyLevelProgress(),
    enabled: Boolean(userId),
  });
}

export function usePublicProfile(userId: string) {
  return useQuery({
    queryKey: profileKeys.detail(userId),
    queryFn: () => getPublicUserProfile(userId),
    enabled: Boolean(userId),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { updateAuthenticatedUser } = useAuth();

  return useMutation({
    mutationFn: (input: UpdateProfileFormData) =>
      profileService.updateCurrentProfile(input),
    onSuccess: async (profile) => {
      const userId = profile.id;
      queryClient.setQueryData<UserProfile | null>(
        profileKeys.current(userId),
        (current) =>
          current
            ? {
                ...current,
                name: profile.name,
                email: profile.email,
                phone: profile.phone,
                avatarUrl: profile.avatarUrl,
                designation: profile.designation,
                specialization: profile.specialization,
                location: profile.location,
                bio: profile.bio,
                role: profile.role,
                field: profile.field,
                locationVisible: profile.locationVisible,
                availability: profile.availability,
                userType: profile.userType,
                profileVisibility: profile.profileVisibility,
              }
            : profile,
      );
      updateAuthenticatedUser({
        name: profile.name,
        email: profile.email ?? null,
        image: profile.avatarUrl,
      });
      await queryClient.invalidateQueries({
        queryKey: profileKeys.current(userId),
      });
      await queryClient.invalidateQueries({
        queryKey: profileKeys.detail(userId),
      });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: profileKeys.all,
      });
    },
  });
}
