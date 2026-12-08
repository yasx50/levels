import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ProfileActions,
  ProfileBioCard,
  ProfileHeader,
  ProfileInfo,
  ProfileOverviewCard,
  ProfileOverviewHeading,
} from '@/components/profile/ProfileSections';
import { AuthColors } from '@/constants/theme';
import {
  useProfile,
  useProfileLevel,
  useProfileOverview,
} from '@/hooks/useProfile';
import { useUserSkills } from '@/hooks/useSkills';
import { useEvidenceByUser } from '@/hooks/useEvidence';
import type { UserProfile } from '@/types/profile';

export default function Profile() {
  const { data, error, isPending, isRefetching, refetch } = useProfile();
  const profile = data ?? null;
  const { data: overview, error: overviewError, isPending: overviewPending } =
    useProfileOverview(profile?.id ?? '');
  const { data: level, error: levelError } = useProfileLevel(profile?.id ?? '');
  const userSkills = useUserSkills(profile?.id ?? '');
  const userEvidence = useEvidenceByUser(profile?.id ?? '');
  const profileWithLevel = profile
    ? {
        ...profile,
        experienceLevel: level?.level
          ? `${level.level.name} · Level ${level.levelNumber}`
          : '',
      }
    : null;

  const shareProfile = useCallback(async (profile: UserProfile) => {
    try {
      await Share.share({
        message: [
          `${profile.name} — ${profile.designation}`,
          profile.specialization,
          profile.bio,
        ]
          .filter(Boolean)
          .join('\n'),
        title: `${profile.name}'s SEN profile`,
      });
    } catch (shareError) {
      Alert.alert(
        'Unable to share profile',
        shareError instanceof Error
          ? shareError.message
          : 'Please try sharing your profile again.',
      );
    }
  }, []);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[AuthColors.primary]}
            refreshing={isRefetching}
            tintColor={AuthColors.primary}
            onRefresh={() => {
              void refetch();
            }}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ProfileHeader
          onNotifications={() => router.push('/notifications')}
          onSettings={() => router.push('/settings')}
        />

        {isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} size="small" />
            <Text style={styles.stateText}>Loading your profile...</Text>
          </View>
        ) : error ? (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.primary} name="cloud-offline-outline" size={24} />
            <Text style={styles.stateTitle}>We couldn&apos;t load your profile</Text>
            <Text style={styles.stateText}>
              {error instanceof Error
                ? error.message
                : 'Something went wrong while loading your profile.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
              onPress={() => {
                void refetch();
              }}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : profile ? (
          <>
            <ProfileInfo profile={profileWithLevel ?? profile} />
            {levelError ? (
              <Text style={styles.auxiliaryError}>
                Your level information is temporarily unavailable.
              </Text>
            ) : null}
            <ProfileActions
              onAddEvidence={() => router.push({
                pathname: '/evidence/add',
                params: { previous: 'Profile' },
              })}
              onEdit={() => router.push('/profile/edit')}
              onShare={() => {
                void shareProfile(profile);
              }}
            />
            <ProfileBioCard profile={profile} />
            {userSkills.data?.length ? (
              <View style={styles.skillsCard}>
                <Text style={styles.skillsTitle}>Skills</Text>
                {userSkills.data.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    style={styles.skillRow}
                    onPress={() => router.push({
                      pathname: '/skills/[skillId]',
                      params: { skillId: item.skillId, userId: profile.id },
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillName}>{item.skill.name}</Text>
                      {item.yearsExperience !== null ? (
                        <Text style={styles.skillMeta}>
                          {Number(item.yearsExperience)} years experience
                        </Text>
                      ) : null}
                    </View>
                    <Ionicons color={AuthColors.primary} name="chevron-forward" size={16} />
                  </Pressable>
                ))}
              </View>
            ) : userSkills.isPending ? (
              <Text style={styles.auxiliaryState}>Loading your skills...</Text>
            ) : (
              <View style={styles.emptySkills}>
                <Text style={styles.stateText}>No skills assigned yet.</Text>
              </View>
            )}
            {userEvidence.data?.length ? (
              <View style={styles.skillsCard}>
                <Text style={styles.skillsTitle}>Evidence</Text>
                {userEvidence.data.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    style={styles.skillRow}
                    onPress={() => router.push({
                      pathname: '/evidence/[evidenceId]',
                      params: { evidenceId: item.id },
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillName}>{item.title}</Text>
                      <Text style={styles.skillMeta}>
                        {item.userSkill?.skill.name ?? item.type}
                      </Text>
                    </View>
                    <Ionicons color={AuthColors.primary} name="chevron-forward" size={16} />
                  </Pressable>
                ))}
              </View>
            ) : userEvidence.isPending ? (
              <Text style={styles.auxiliaryState}>Loading your evidence...</Text>
            ) : userEvidence.error ? (
              <Text style={styles.auxiliaryError}>Your evidence could not be loaded.</Text>
            ) : null}
            <ProfileOverviewHeading />
            {overview ? <ProfileOverviewCard overview={overview} /> : null}
            {overviewPending ? (
              <Text style={styles.auxiliaryState}>Loading your skills...</Text>
            ) : null}
            {overviewError ? (
              <Text style={styles.auxiliaryError}>
                Your skills could not be loaded.
              </Text>
            ) : null}
          </>
        ) : (
          <View style={styles.emptyPanel}>
            <View style={styles.emptyIcon}>
              <Ionicons color={AuthColors.primary} name="person-outline" size={23} />
            </View>
            <Text style={styles.stateTitle}>We couldn&apos;t find your profile</Text>
            <Text style={styles.stateText}>
              Your account is not connected to a user profile yet.
            </Text>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
              onPress={() => {
                void refetch();
              }}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: AuthColors.background,
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    maxWidth: 560,
    paddingBottom: 22,
    paddingHorizontal: 20,
    paddingTop: 7,
    width: '100%',
  },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 18,
    padding: 21,
  },
  stateTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  stateText: {
    color: AuthColors.secondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7,
    textAlign: 'center',
  },
  auxiliaryState: {
    color: AuthColors.secondary,
    fontSize: 11,
    marginTop: 8,
    textAlign: 'center',
  },
  auxiliaryError: {
    color: AuthColors.secondary,
    fontSize: 10,
    marginBottom: 8,
    textAlign: 'center',
  },
  retryButton: {
    alignItems: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 40,
    paddingHorizontal: 16,
  },
  retryText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyPanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 30,
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: '#F8EEE8',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  pressed: {
    opacity: 0.75,
  },
  skillsCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
    padding: 15,
  },
  skillsTitle: {
    color: AuthColors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  skillRow: {
    alignItems: 'center',
    borderBottomColor: AuthColors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingVertical: 10,
  },
  skillName: {
    color: AuthColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  skillMeta: {
    color: AuthColors.secondary,
    fontSize: 10,
    marginTop: 3,
  },
  emptySkills: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
    padding: 16,
  },
});
