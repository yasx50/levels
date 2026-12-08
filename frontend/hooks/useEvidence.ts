import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  acknowledgeEvidence,
  createEvidence,
  getDiscoverEvidence,
  getEvidenceAcknowledgements,
  getEvidenceByUser,
  getEvidenceDetail,
} from '@/services/evidence';
import type { CreateEvidenceInput } from '@/services/evidence';
import { profileKeys } from '@/hooks/useProfile';
import { skillKeys } from '@/hooks/useSkills';

export const evidenceKeys = {
  all: ['evidence'] as const,
  discovery: () => [...evidenceKeys.all, 'discover'] as const,
  user: (userId: string) => [...evidenceKeys.all, 'user', userId] as const,
  detail: (evidenceId: string) =>
    [...evidenceKeys.all, 'detail', evidenceId] as const,
  acknowledgements: (evidenceId: string) =>
    [...evidenceKeys.all, 'acknowledgements', evidenceId] as const,
};

export function useDiscoverEvidence() {
  return useQuery({
    queryKey: evidenceKeys.discovery(),
    queryFn: getDiscoverEvidence,
  });
}

export function useEvidenceByUser(userId: string) {
  return useQuery({
    queryKey: evidenceKeys.user(userId),
    queryFn: () => getEvidenceByUser(userId),
    enabled: Boolean(userId),
  });
}

export function useEvidenceDetail(evidenceId: string) {
  return useQuery({
    queryKey: evidenceKeys.detail(evidenceId),
    queryFn: () => getEvidenceDetail(evidenceId),
    enabled: Boolean(evidenceId),
  });
}

export function useEvidenceAcknowledgements(
  evidenceId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: evidenceKeys.acknowledgements(evidenceId),
    queryFn: () => getEvidenceAcknowledgements(evidenceId),
    enabled: Boolean(evidenceId) && enabled,
  });
}

export function useCreateEvidence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEvidenceInput) => createEvidence(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: evidenceKeys.all }),
        queryClient.invalidateQueries({ queryKey: profileKeys.all }),
        queryClient.invalidateQueries({ queryKey: skillKeys.all }),
      ]);
    },
  });
}

export function useAcknowledgeEvidence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acknowledgeEvidence,
    onSuccess: async (_result, input) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evidenceKeys.acknowledgements(input.evidenceId),
        }),
        queryClient.invalidateQueries({
          queryKey: evidenceKeys.detail(input.evidenceId),
        }),
        queryClient.invalidateQueries({ queryKey: evidenceKeys.all }),
        queryClient.invalidateQueries({ queryKey: skillKeys.all }),
        queryClient.invalidateQueries({ queryKey: profileKeys.all }),
      ]);
    },
    onError: async (_error, input) => {
      await queryClient.invalidateQueries({
        queryKey: evidenceKeys.acknowledgements(input.evidenceId),
      });
    },
  });
}
