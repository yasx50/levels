import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  SkillEvidenceSection,
  SkillOverviewSection,
  SkillPeopleSection,
} from '@/components/skills/SkillDetailSections';
import { useAppBack } from '@/hooks/useAppBack';
import { AuthColors } from '@/constants/theme';
import {
  useUserSkillDetail,
} from '@/hooks/useSkills';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/services/api';

const TABS = ['Overview', 'Evidence', 'People'] as const;
type DetailTab = (typeof TABS)[number];

export default function SkillDetail() {
  const goBack = useAppBack('/(tabs)/skills');
  const { user } = useAuth();
  const { skillId: param, userId: userParam } = useLocalSearchParams<{
    skillId: string | string[];
    userId?: string | string[];
  }>();
  const skillId = Array.isArray(param) ? param[0] : param ?? '';
  const routeUserId = Array.isArray(userParam) ? userParam[0] : userParam;
  const userId = routeUserId || user?.id || '';
  const [activeTab, setActiveTab] = useState<DetailTab>('Overview');

  const skillQuery = useUserSkillDetail(userId, skillId);
  const skill = skillQuery.data;
  const hasValidParams = Boolean(userId && skillId);
  const evidence = skill?.evidence ?? [];
  const people = skill?.people ?? [];
  const isRefreshing = skillQuery.isRefetching;
  const errorStatus =
    skillQuery.error instanceof ApiError ? skillQuery.error.status : null;
  const errorTitle =
    errorStatus === 401
      ? 'Your session has expired'
      : errorStatus === 403
        ? 'This skill is not accessible'
        : errorStatus === 404
          ? 'Skill not found'
          : errorStatus !== null && errorStatus >= 500
            ? 'The server could not load this skill'
            : 'Could not load this skill';
  const errorDescription =
    errorStatus === 401
      ? 'Sign in again to view this skill.'
      : errorStatus === 403
        ? 'The owner profile or evidence is not available to your account.'
        : errorStatus === 404
          ? 'This skill is not assigned to the selected profile.'
          : skillQuery.error instanceof Error
            ? skillQuery.error.message
            : 'Check your connection and try again.';
  const canRetry =
    errorStatus === null || errorStatus === 429 || errorStatus >= 500;

  useEffect(() => {
    if (__DEV__ && skillQuery.error) {
      console.warn('Skill detail request failed', { status: errorStatus });
    }
  }, [errorStatus, skillQuery.error]);

  const refresh = () => {
    void Promise.all([
      skillQuery.refetch(),
    ]);
  };

  const openEvidence = (evidenceId: string) => {
    router.push({
      pathname: '/evidence/[evidenceId]',
      params: { evidenceId, skillId },
    });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[AuthColors.primary]}
            refreshing={isRefreshing}
            tintColor={AuthColors.primary}
            onRefresh={refresh}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            hitSlop={8}
            style={styles.backButton}
            onPress={goBack}
          >
            <Ionicons color={AuthColors.text} name="arrow-back" size={20} />
          </Pressable>
          <Text style={styles.topBarTitle}>Skill details</Text>
          <View style={styles.topBarSpacer} />
        </View>

        {!hasValidParams ? (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.primary} name="alert-circle-outline" size={24} />
            <Text style={styles.stateTitle}>Skill link unavailable</Text>
            <Text style={styles.stateText}>
              This link is missing the profile or skill identifier. Return to the profile and open the skill again.
            </Text>
          </View>
        ) : null}

        {hasValidParams && skillQuery.isPending ? (
          <View style={styles.skeletonPanel}>
            <View style={styles.skeletonIcon} />
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonStats} />
            <Text style={styles.stateText}>Loading skill details...</Text>
          </View>
        ) : null}

        {hasValidParams && skillQuery.error && (
          <View style={styles.statePanel}>
            <Ionicons
              color={AuthColors.primary}
              name={errorStatus === 404 ? 'search-outline' : 'cloud-offline-outline'}
              size={24}
            />
            <Text style={styles.stateTitle}>{errorTitle}</Text>
            <Text style={styles.stateText}>{errorDescription}</Text>
            {canRetry ? (
              <Pressable
                accessibilityRole="button"
                style={styles.retryButton}
                onPress={() => void skillQuery.refetch()}
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        {hasValidParams && !skillQuery.isPending && !skillQuery.error && !skill && (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.primary} name="alert-circle-outline" size={24} />
            <Text style={styles.stateTitle}>Skill details unavailable</Text>
            <Text style={styles.stateText}>
              The server returned no details for this skill. Try loading it again.
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void skillQuery.refetch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}

        {skill ? (
          <>
            <View style={styles.skillHeader}>
              <View style={styles.skillIcon}>
                <Ionicons color={AuthColors.primary} name="sparkles-outline" size={24} />
              </View>
              <View style={styles.skillHeading}>
                <Text style={styles.skillName}>{skill.name}</Text>
                <Text style={styles.category}>{skill.category}</Text>
              </View>
              {skill.isOwnSkill === false && skill.owner ? (
                <Text style={styles.ownerText}>
                  {skill.owner.name}
                  {skill.owner.designation ? ` · ${skill.owner.designation}` : ''}
                </Text>
              ) : null}
              {skill.description ? (
                <Text style={styles.tagline}>{skill.description}</Text>
              ) : null}

              <View style={styles.metaRow}>
                {skill.status ? (
                  <View style={styles.metaItem}>
                    <Ionicons color={AuthColors.secondary} name="ribbon-outline" size={15} />
                    <Text style={styles.metaText}>
                      {skill.status.toLowerCase().replace(/_/g, ' ')}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.metaItem}>
                  <Ionicons color={AuthColors.secondary} name="time-outline" size={15} />
                  <Text style={styles.metaText}>
                    {skill.statistics.experienceYears === null
                      ? 'Experience not provided'
                      : `${skill.experienceYears} yr${skill.experienceMonths > 0 ? ` ${skill.experienceMonths} mo` : ''}`}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons color={AuthColors.secondary} name="people-outline" size={15} />
                  <Text style={styles.metaText}>
                    {skill.acknowledgements} acknowledgements
                  </Text>
                </View>
              </View>

              <Text style={styles.neutralProgress}>
                Skill strength is not calculated by the backend.
              </Text>
            </View>

            {skill.isOwnSkill ? (
              <Pressable
                accessibilityRole="button"
                style={styles.addEvidenceButton}
                onPress={() => router.push({
                  pathname: '/evidence/add',
                  params: {
                    skillId,
                    userSkillId: skill.userSkillId,
                    previous: 'Skill details',
                  },
                })}
              >
                <Ionicons color={AuthColors.primary} name="add-circle-outline" size={17} />
                <Text style={styles.addEvidenceText}>Add evidence</Text>
              </Pressable>
            ) : null}

            <View style={styles.tabs}>
              {TABS.map((tab) => (
                <Pressable
                  key={tab}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === tab }}
                  style={[styles.tab, activeTab === tab && styles.activeTab]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                    {tab}
                  </Text>
                  {tab === 'Evidence' && evidence.length > 0 ? (
                    <Text style={[styles.tabCount, activeTab === tab && styles.activeTabText]}>
                      {evidence.length}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </View>

            {activeTab === 'Overview' &&
              (skillQuery.isPending ? (
                <SectionLoading />
              ) : skillQuery.error ? (
                <SectionError onRetry={refresh} />
              ) : (
                <SkillOverviewSection
                  evidence={evidence}
                  skill={skill}
                  onEvidencePress={openEvidence}
                />
              ))}
            {activeTab === 'Evidence' &&
              (skillQuery.isPending ? (
                <SectionLoading />
              ) : skillQuery.error ? (
                <SectionError onRetry={() => void skillQuery.refetch()} />
              ) : (
                <SkillEvidenceSection evidence={evidence} onEvidencePress={openEvidence} />
              ))}
            {activeTab === 'People' &&
              (skillQuery.isPending ? (
                <SectionLoading />
              ) : skillQuery.error ? (
                <SectionError onRetry={() => void skillQuery.refetch()} />
              ) : (
                <SkillPeopleSection people={people} />
              ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionLoading() {
  return (
    <View style={styles.sectionLoading}>
      <ActivityIndicator color={AuthColors.primary} size="small" />
      <Text style={styles.stateText}>Loading skill information...</Text>
    </View>
  );
}

function SectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.sectionError}>
      <Text style={styles.stateText}>We couldn&apos;t load this section.</Text>
      <Pressable accessibilityRole="button" onPress={onRetry}>
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>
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
    paddingBottom: 26,
    paddingHorizontal: 20,
    width: '100%',
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: 11,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  topBarTitle: {
    color: AuthColors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 12,
  },
  topBarSpacer: {
    width: 40,
  },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    padding: 22,
  },
  skeletonPanel: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    padding: 22,
  },
  skeletonIcon: {
    backgroundColor: '#ECE8DF',
    borderRadius: 13,
    height: 48,
    width: 48,
  },
  skeletonTitle: {
    backgroundColor: '#ECE8DF',
    borderRadius: 6,
    height: 22,
    marginTop: 14,
    width: '62%',
  },
  skeletonLine: {
    backgroundColor: '#ECE8DF',
    borderRadius: 6,
    height: 13,
    marginTop: 9,
    width: '38%',
  },
  skeletonStats: {
    backgroundColor: '#ECE8DF',
    borderRadius: 8,
    height: 60,
    marginTop: 20,
    width: '100%',
  },
  stateTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
  },
  stateText: {
    color: AuthColors.secondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    alignItems: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 13,
    minHeight: 38,
    paddingHorizontal: 16,
  },
  retryText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  skillHeader: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 13,
    padding: 17,
  },
  addEvidenceButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  addEvidenceText: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  skillIcon: {
    alignItems: 'center',
    backgroundColor: '#F8EEE8',
    borderRadius: 13,
    height: 48,
    justifyContent: 'center',
    marginBottom: 13,
    width: 48,
  },
  skillHeading: {
    paddingRight: 82,
  },
  skillName: {
    color: AuthColors.text,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  category: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  ownerText: {
    color: AuthColors.secondary,
    fontSize: 10,
    marginTop: 7,
  },
  proficiencyBadge: {
    backgroundColor: '#F4F2EC',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    position: 'absolute',
    right: 16,
    top: 17,
  },
  proficiencyText: {
    color: AuthColors.secondary,
    fontSize: 9,
    fontWeight: '700',
  },
  tagline: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 16,
  },
  metaItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  metaText: {
    color: AuthColors.secondary,
    fontSize: 10,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 17,
  },
  progressLabel: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '600',
  },
  progressValue: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  progressTrack: {
    backgroundColor: '#F0EEE8',
    borderRadius: 4,
    height: 7,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: AuthColors.primary,
    borderRadius: 4,
    height: '100%',
  },
  neutralProgress: {
    color: AuthColors.secondary,
    fontSize: 10,
    marginTop: 14,
  },
  tabs: {
    borderBottomColor: AuthColors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    marginBottom: 18,
    marginTop: 21,
  },
  tab: {
    alignItems: 'center',
    borderBottomColor: 'transparent',
    borderBottomWidth: 2,
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    minHeight: 44,
  },
  activeTab: {
    borderBottomColor: AuthColors.primary,
  },
  tabText: {
    color: AuthColors.secondary,
    fontSize: 11,
    fontWeight: '600',
  },
  activeTabText: {
    color: AuthColors.primary,
  },
  tabCount: {
    color: AuthColors.secondary,
    fontSize: 9,
  },
  sectionLoading: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 22,
  },
  sectionError: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 22,
  },
});
