import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiscoveryPeopleList } from '@/components/discover/DiscoveryPeopleList';
import { ProjectDiscoveryCard } from '@/components/discover/ProjectDiscoveryCard';
import { SkillDiscoveryCard } from '@/components/discover/SkillDiscoveryCard';
import { DashboardHeader } from '@/components/home/DashboardHeader';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useDiscoveryFeed } from '@/hooks/useDiscover';
import { useDiscoverEvidence } from '@/hooks/useEvidence';
import type { EvidenceRecord } from '@/services/evidence';
import {
  mockDiscoverProjects,
  mockDiscoverSkills,
} from '@/services/discover.mock';

type DiscoverTab = 'people' | 'skills' | 'projects' | 'evidence';

const TABS: { id: DiscoverTab; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'evidence', label: 'Evidence' },
];

export default function Discover() {
  const { user } = useAuth();
  const evidenceQuery = useDiscoverEvidence();
  const [activeTab, setActiveTab] = useState<DiscoverTab>('people');
  const [search, setSearch] = useState('');
  const [skillDetailNotice, setSkillDetailNotice] = useState<string | null>(null);
  const discovery = useDiscoveryFeed(user?.id ?? '', search);

  const normalizedSearch = search.trim().replace(/\s+/g, ' ').toLowerCase();
  const people = discovery.data?.pages.flatMap((page) => page.people) ?? [];
  const skills = useMemo(() => {
    if (!normalizedSearch) return mockDiscoverSkills;
    return mockDiscoverSkills.filter((skill) =>
      [skill.name, skill.category, skill.description]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [normalizedSearch]);
  const projects = useMemo(() => {
    if (!normalizedSearch) return mockDiscoverProjects;
    return mockDiscoverProjects.filter((project) =>
      [project.title, project.description, project.category, ...project.technologies]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [normalizedSearch]);
  const evidence = useMemo(() => {
    const items = evidenceQuery.data ?? [];
    if (!normalizedSearch) return items;
    return items.filter((item) =>
      [
        item.title,
        item.description ?? '',
        item.organization ?? '',
        item.type,
        item.user.name,
        item.user.role ?? '',
        item.userSkill?.skill.name ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [evidenceQuery.data, normalizedSearch]);

  const visibleCount =
    activeTab === 'people'
      ? people.length
      : activeTab === 'skills'
        ? skills.length
        : activeTab === 'projects'
          ? projects.length
          : evidence.length;

  const openSuggestedSkill = (skillName: string) => {
    const ownerSkill = people
      .flatMap((person) =>
        (person.skillDetails ?? [])
          .filter(
            (detail) =>
              detail.name.trim().toLowerCase() === skillName.trim().toLowerCase(),
          )
          .map((detail) => ({
            userId: person.id,
            skillId: detail.id,
          })),
      )[0];

    if (!ownerSkill) {
      setSkillDetailNotice(
        `No member profile with ${skillName} is available to view right now.`,
      );
      return;
    }

    setSkillDetailNotice(null);
    router.push({
      pathname: '/skills/[skillId]',
      params: {
        skillId: ownerSkill.skillId,
        userId: ownerSkill.userId,
      },
    });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[AuthColors.primary]}
            refreshing={discovery.isRefetching}
            tintColor={AuthColors.primary}
            onRefresh={() => void discovery.refetch()}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader avatar={user?.image} />

        <View style={styles.introduction}>
          <Text style={styles.title}>Discover</Text>
          <Text style={styles.subtitle}>
            Find people, evidence, and ideas that move your work forward.
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons color={AuthColors.muted} name="search-outline" size={18} />
          <TextInput
            accessibilityLabel="Search people, skills, and projects"
            autoCapitalize="none"
            placeholder="Search people, skills, projects"
            placeholderTextColor={AuthColors.muted}
            returnKeyType="search"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 ? (
            <Pressable
              accessibilityLabel="Clear search"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setSearch('')}
            >
              <Ionicons color={AuthColors.secondary} name="close-circle" size={18} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.tabs}>
          {TABS.map((tab) => (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab.id }}
              style={[styles.tab, activeTab === tab.id && styles.activeTab]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeTab === 'people' && discovery.isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} size="small" />
            <Text style={styles.stateText}>Loading people...</Text>
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        ) : activeTab === 'people' && discovery.isError ? (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.primary} name="cloud-offline-outline" size={24} />
            <Text style={styles.stateTitle}>We couldn&apos;t load people</Text>
            <Text style={styles.stateText}>
              {discovery.error instanceof Error
                ? discovery.error.message
                : 'Please check your connection and try again.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void discovery.refetch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : activeTab === 'evidence' && evidenceQuery.isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} size="small" />
            <Text style={styles.stateText}>Loading evidence...</Text>
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        ) : activeTab === 'evidence' && evidenceQuery.isError ? (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.primary} name="cloud-offline-outline" size={24} />
            <Text style={styles.stateTitle}>We couldn&apos;t load evidence</Text>
            <Text style={styles.stateText}>
              {evidenceQuery.error instanceof Error
                ? evidenceQuery.error.message
                : 'Please check your connection and try again.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void evidenceQuery.refetch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {activeTab === 'people' ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Suggested for you</Text>
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={6}
                    onPress={() =>
                      router.push({
                        pathname: '/discover/people',
                        params: search.trim() ? { query: search.trim() } : {},
                      })
                    }
                  >
                    <Text style={styles.viewAll}>View all people</Text>
                  </Pressable>
                </View>
                {people.length > 0 ? (
                  <>
                    <DiscoveryPeopleList people={people} />
                    {discovery.hasNextPage ? (
                      <Pressable
                        accessibilityRole="button"
                        disabled={discovery.isFetchingNextPage}
                        style={styles.loadMoreButton}
                        onPress={() => void discovery.fetchNextPage()}
                      >
                        {discovery.isFetchingNextPage ? (
                          <ActivityIndicator color={AuthColors.primary} />
                        ) : (
                          <Text style={styles.viewAll}>Load more people</Text>
                        )}
                      </Pressable>
                    ) : null}
                  </>
                ) : (
                  <EmptyState
                    isEmpty={!normalizedSearch}
                    query={search}
                  />
                )}
              </>
            ) : null}

            {activeTab === 'skills' ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Suggested skills</Text>
                  <Text style={styles.resultCount}>{visibleCount} skills</Text>
                </View>
                {skills.length > 0 ? (
                  skills.map((skill) => (
                    <SkillDiscoveryCard
                      key={skill.id}
                      skill={skill}
                      onPress={() => openSuggestedSkill(skill.name)}
                    />
                  ))
                ) : (
                  <EmptyState query={search} />
                )}
                {skillDetailNotice ? (
                  <Text style={styles.skillDetailNotice}>{skillDetailNotice}</Text>
                ) : null}
              </>
            ) : null}

            {activeTab === 'projects' ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Suggested projects</Text>
                  <Text style={styles.resultCount}>{visibleCount} projects</Text>
                </View>
                {projects.length > 0 ? (
                  projects.map((project) => (
                    <ProjectDiscoveryCard
                      key={project.id}
                      project={project}
                      onPress={() =>
                        router.push({
                          pathname: '/projects/[projectId]',
                          params: { projectId: project.id },
                        })
                      }
                    />
                  ))
                ) : (
                  <EmptyState query={search} />
                )}
              </>
            ) : null}

            {activeTab === 'evidence' ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Evidence from the SEN community</Text>
                  <Text style={styles.resultCount}>{visibleCount} items</Text>
                </View>
                {evidence.length ? (
                  evidence.map((item) => (
                    <EvidenceDiscoveryCard
                      key={item.id}
                      item={item}
                      onPress={() => router.push({
                        pathname: '/evidence/[evidenceId]',
                        params: { evidenceId: item.id },
                      })}
                      onOwnerPress={() => router.push({
                        pathname: '/users/[userId]',
                        params: { userId: item.userId },
                      })}
                    />
                  ))
                ) : (
                  <EmptyState
                    emptyTitle="No evidence to discover yet"
                    emptyDescription="Published evidence will appear here when it is visible to you."
                    query={search}
                  />
                )}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function EvidenceDiscoveryCard({
  item,
  onPress,
  onOwnerPress,
}: {
  item: EvidenceRecord;
  onPress: () => void;
  onOwnerPress: () => void;
}) {
  return (
    <View style={styles.evidenceCard}>
      <Pressable
        accessibilityRole="button"
        style={styles.evidenceCardMain}
        onPress={onPress}
      >
        <Text style={styles.evidenceType}>
          {item.type.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())} evidence
        </Text>
        <Text numberOfLines={2} style={styles.evidenceTitle}>{item.title}</Text>
        {item.description ? (
          <Text numberOfLines={3} style={styles.evidenceDescription}>
            {item.description}
          </Text>
        ) : null}
        <Text style={styles.evidenceMeta}>
          {item.userSkill?.skill.name ?? 'Professional evidence'}
          {item.organization ? ` · ${item.organization}` : ''}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        style={styles.evidenceOwner}
        onPress={onOwnerPress}
      >
        <View style={styles.evidenceAvatar}>
          {item.user.avatarUrl ? (
            <Image source={{ uri: item.user.avatarUrl }} style={styles.evidenceAvatarImage} />
          ) : (
            <Text style={styles.evidenceAvatarText}>
              {item.user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase()}
            </Text>
          )}
        </View>
        <View style={styles.evidenceOwnerCopy}>
          <Text numberOfLines={1} style={styles.evidenceOwnerName}>{item.user.name}</Text>
          <Text numberOfLines={1} style={styles.evidenceMeta}>
            {item.user.role || item.user.field || `Level ${item.user.levelNumber}`}
          </Text>
        </View>
        <Ionicons color={AuthColors.muted} name="chevron-forward" size={15} />
      </Pressable>
    </View>
  );
}

function EmptyState({
  query,
  isEmpty = false,
  emptyTitle,
  emptyDescription,
}: {
  query: string;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  return (
    <View style={styles.emptyPanel}>
      <View style={styles.emptyIcon}>
        <Ionicons color={AuthColors.primary} name="search-outline" size={22} />
      </View>
      <Text style={styles.emptyTitle}>
        {emptyTitle ?? (isEmpty ? 'No people to discover yet' : 'No discoveries found')}
      </Text>
      <Text style={styles.emptyDescription}>
        {emptyDescription ?? (isEmpty
          ? 'There are no other profiles available right now.'
          : query.trim()
            ? `No matches found for "${query.trim()}". Try a broader search.`
            : 'Try refreshing or check back later.')}
      </Text>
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
    paddingBottom: 24,
    paddingHorizontal: 20,
    width: '100%',
  },
  introduction: {
    marginTop: -4,
  },
  title: {
    color: AuthColors.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 18,
    minHeight: 48,
    paddingHorizontal: 13,
  },
  searchInput: {
    color: AuthColors.text,
    flex: 1,
    fontSize: 12,
    paddingHorizontal: 9,
  },
  tabs: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 20,
    marginTop: 14,
  },
  tab: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 40,
  },
  activeTab: {
    backgroundColor: AuthColors.primary,
    borderColor: AuthColors.primary,
  },
  tabText: {
    color: AuthColors.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  activeTabText: {
    color: AuthColors.card,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: AuthColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  viewAll: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  resultCount: {
    color: AuthColors.secondary,
    fontSize: 10,
  },
  evidenceCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    padding: 13,
  },
  evidenceCardMain: {
    paddingBottom: 11,
  },
  evidenceType: {
    color: AuthColors.primary,
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  evidenceTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 5,
  },
  evidenceDescription: {
    color: AuthColors.secondary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 7,
  },
  evidenceMeta: {
    color: AuthColors.secondary,
    fontSize: 9,
    marginTop: 5,
  },
  evidenceOwner: {
    alignItems: 'center',
    borderTopColor: AuthColors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
  },
  evidenceAvatar: {
    alignItems: 'center',
    backgroundColor: '#F1E8DF',
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  evidenceAvatarText: {
    color: AuthColors.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  evidenceAvatarImage: {
    height: '100%',
    width: '100%',
  },
  evidenceOwnerCopy: {
    flex: 1,
  },
  evidenceOwnerName: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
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
    marginTop: 8,
  },
  skeletonCard: {
    alignSelf: 'stretch',
    backgroundColor: '#F3F1E9',
    borderRadius: 12,
    height: 72,
    marginTop: 12,
  },
  retryButton: {
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 38,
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
    paddingHorizontal: 24,
    paddingVertical: 30,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: '#F8EEE8',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  emptyTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
  },
  emptyDescription: {
    color: AuthColors.secondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
    textAlign: 'center',
  },
  skillDetailNotice: {
    color: AuthColors.secondary,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
    textAlign: 'center',
  },
  loadMoreButton: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    marginBottom: 12,
    minHeight: 42,
  },
});
