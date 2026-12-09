import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DashboardHeader } from '@/components/home/DashboardHeader';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { profileKeys } from '@/hooks/useProfile';
import { skillKeys, useSkills, useUserSkills } from '@/hooks/useSkills';
import { skillsService } from '@/services/skills';
import { assignUserSkill } from '@/services/users';
import {
  SKILL_CATEGORIES,
  type Skill,
  type SkillCategory,
  type SkillLibraryItem,
  type SelectedSkill,
  type UserSkill,
} from '@/types/skills';

const EXPERIENCE_OPTIONS = [
  { label: 'Less than 1 year', years: 0, months: 6 },
  { label: '1 year', years: 1, months: 0 },
  { label: '2 years', years: 2, months: 0 },
  { label: '3 years', years: 3, months: 0 },
  { label: '4 years', years: 4, months: 0 },
  { label: '5+ years', years: 5, months: 0 },
] as const;

export default function Skills() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const globalSkills = useSkills();
  const profileSkillsQuery = useUserSkills(user?.id ?? '');
  const profileSkills = useMemo<Skill[]>(() =>
    (profileSkillsQuery.data ?? []).map((item) => ({
      id: item.skillId,
      name: item.skill.name,
      category: SKILL_CATEGORIES.find((category) =>
        category.toLowerCase() === (item.skill.category ?? '').toLowerCase(),
      ) ?? 'Other',
      experienceYears: item.yearsExperience === null
        ? 0
        : Math.floor(Number(item.yearsExperience)),
      experienceMonths: item.yearsExperience === null
        ? 0
        : Math.round((Number(item.yearsExperience) - Math.floor(Number(item.yearsExperience))) * 12),
      proficiency: 'Intermediate',
      acknowledgements: item.acknowledgementCount,
      progress: 0,
      description: '',
      evidence: [],
      people: [],
      statistics: {
        acknowledgements: item.acknowledgementCount,
        evidenceItems: item.evidenceCount,
        experienceYears: item.yearsExperience === null
          ? null
          : Number(item.yearsExperience),
      },
    })),
  [profileSkillsQuery.data]);
  const library = useMemo<SkillLibraryItem[]>(
    () => [
      ...(globalSkills.data ?? []).map((skill) => ({
        id: skill.id,
        name: skill.name,
        category: skill.category,
      })),
    ],
    [globalSkills.data],
  );
  const error = profileSkillsQuery.error ?? globalSkills.error;
  const isPending = profileSkillsQuery.isPending || globalSkills.isPending;
  const isRefetching =
    profileSkillsQuery.isRefetching || globalSkills.isRefetching;
  const refetch = () => {
    void Promise.all([
      profileSkillsQuery.refetch(),
      globalSkills.refetch(),
    ]);
  };
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SkillCategory | 'All'>('All');
  const [selected, setSelected] = useState<SelectedSkill[]>([]);
  const [customVisible, setCustomVisible] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<SkillCategory | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleLibrary = useMemo(
    () =>
      library.filter((skill) => {
        const matchesCategory = category === 'All' || skill.category === category;
        const matchesSearch =
          !normalizedSearch ||
          skill.name.toLowerCase().includes(normalizedSearch) ||
          skill.category.toLowerCase().includes(normalizedSearch);
        return matchesCategory && matchesSearch;
      }),
    [category, library, normalizedSearch],
  );

  const profileSkillItems: UserSkill[] = profileSkills.map((skill) => ({
    id: skill.id,
    skillId: skill.id,
    name: skill.name,
    category: skill.category,
    status: skill.progress >= 75 ? 'Advanced' : 'Learning',
    acknowledgementCount: skill.acknowledgements,
    evidenceCount: skill.evidence.length,
    experienceYears: skill.experienceYears,
    experienceMonths: skill.experienceMonths,
  }));

  const evidenceCount = profileSkills.reduce(
    (total, skill) => total + skill.evidence.length,
    0,
  );
  const claimedCount = profileSkills.length;

  const toggleSelection = (skill: SkillLibraryItem) => {
    setFeedback(null);
    if (profileSkillItems.some((profileSkill) => profileSkill.name.toLowerCase() === skill.name.toLowerCase())) {
      return;
    }
    setSelected((current) => {
      if (current.some((item) => item.id === skill.id)) {
        return current.filter((item) => item.id !== skill.id);
      }
      return [
        ...current,
        {
          id: skill.id,
          name: skill.name,
          category: skill.category,
          experienceYears: 0,
          experienceMonths: 0,
          isExistingProfileSkill: false,
        },
      ];
    });
  };

  const setExperience = (skillId: string, years: number, months: number) => {
    setSelected((current) =>
      current.map((skill) =>
        skill.id === skillId
          ? { ...skill, experienceYears: years, experienceMonths: months }
          : skill,
      ),
    );
  };

  const removeProfileSkill = (skillId: string) => {
    Alert.alert(
      'Remove skill',
      'This will remove the skill from your profile, not from the SEN skill library.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            queryClient.setQueryData<Skill[]>(
              skillKeys.list(),
              (current = []) => current.filter((skill) => skill.id !== skillId),
            );
            queryClient.setQueryData(
              profileKeys.overview(user?.id ?? ''),
              (current: { stats: { skills: number; projects: number | null } } | undefined) => {
                if (!current) return current;
                return {
                  stats: {
                    ...current.stats,
                    skills: Math.max(0, current.stats.skills - 1),
                  },
                };
              },
            );
            setFeedback('Skill removed from your profile.');
          },
        },
      ],
    );
  };

  const submitCustomSkill = async () => {
    const name = customName.trim();
    if (!name) {
      setFormError('Enter a skill name to continue.');
      return;
    }
    if (!customCategory) {
      setFormError('Choose a category for this skill.');
      return;
    }

    const existing = library.find(
      (skill) => skill.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      setFormError(`“${existing.name}” already exists. Select it from the library instead.`);
      return;
    }
    if (
      profileSkills.some(
        (skill) => skill.name.trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      setFormError('You have already added this skill to your profile.');
      return;
    }

    setIsAdding(true);
    setFormError(null);
    try {
      const created = await skillsService.createSkill({
        name,
        category: customCategory,
        experienceYears: 0,
        experienceMonths: 0,
        proficiency: 'Beginner',
      });
      await queryClient.invalidateQueries({ queryKey: skillKeys.list() });
      setSelected((current) => [
        ...current.filter((item) => item.id !== created.id),
        {
          id: created.id,
          name: created.name,
          category: created.category,
          experienceYears: 0,
          experienceMonths: 0,
          isExistingProfileSkill: false,
        },
      ]);
      setCustomVisible(false);
      setCustomName('');
      setCustomCategory(null);
      setFeedback('Custom skill created and selected.');
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'We could not create this skill. Please try again.',
      );
    } finally {
      setIsAdding(false);
    }
  };

  const addSelectedSkills = async () => {
    const newSelections = selected.filter(
      (item) =>
        !profileSkills.some(
          (profileSkill) =>
            profileSkill.name.toLowerCase() === item.name.toLowerCase(),
        ),
    );
    if (newSelections.length === 0) {
      return;
    }
    if (!user?.id) {
      setFormError('Sign in again before adding skills to your profile.');
      return;
    }

    setIsAdding(true);
    setFormError(null);
    const addedIds: string[] = [];
    try {
      for (const item of newSelections) {
        await assignUserSkill({
          userId: user.id,
          skillId: item.id,
          yearsExperience:
            Math.round((item.experienceYears + item.experienceMonths / 12) * 10) / 10,
        });
        addedIds.push(item.id);
      }
      setFeedback(
        `${addedIds.length} ${addedIds.length === 1 ? 'skill' : 'skills'} added to your profile.`,
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'We could not add these skills. Please try again.',
      );
    } finally {
      if (addedIds.length > 0) {
        setSelected((current) =>
          current.filter((item) => !addedIds.includes(item.id)),
        );
      }
      setIsAdding(false);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: skillKeys.userList(user.id),
        }),
        queryClient.invalidateQueries({
          queryKey: profileKeys.overview(user.id),
        }),
      ]);
    }
  };

  const newSelectionCount = selected.length;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[AuthColors.primary]}
            refreshing={isRefetching}
            tintColor={AuthColors.primary}
            onRefresh={() => void refetch()}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader avatar={user?.image} />

        <View style={styles.introduction}>
          <Text style={styles.title}>Skills</Text>
          <Text style={styles.subtitle}>
            Build your skill profile
          </Text>
          <Text style={styles.description}>
            Show what you know, what you&apos;re learning, and what you want to grow.
          </Text>
        </View>

        {feedback ? (
          <View accessibilityRole="alert" style={styles.feedback}>
            <Ionicons color={AuthColors.primary} name="checkmark-circle-outline" size={17} />
            <Text style={styles.feedbackText}>{feedback}</Text>
          </View>
        ) : null}

        <View style={styles.overviewCard}>
          <OverviewStat label="Total skills" value={profileSkills.length} />
          <View style={styles.overviewDivider} />
          <OverviewStat label="Claimed" value={claimedCount} />
          <View style={styles.overviewDivider} />
          <OverviewStat label="With evidence" value={evidenceCount} />
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Add skills</Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons color={AuthColors.muted} name="search-outline" size={18} />
          <TextInput
            accessibilityLabel="Search skills in SEN"
            autoCapitalize="none"
            placeholder="Search skills in SEN"
            placeholderTextColor={AuthColors.muted}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <Pressable accessibilityLabel="Clear search" hitSlop={8} onPress={() => setSearch('')}>
              <Ionicons color={AuthColors.secondary} name="close-circle" size={18} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          <CategoryChip
            label="All"
            selected={category === 'All'}
            onPress={() => setCategory('All')}
          />
          {SKILL_CATEGORIES.map((item) => (
            <CategoryChip
              key={item}
              label={item}
              selected={category === item}
              onPress={() => setCategory(item)}
            />
          ))}
        </ScrollView>

        {isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} />
            <Text style={styles.stateText}>Loading skills...</Text>
          </View>
        ) : error ? (
          <View style={styles.statePanel}>
            <Text style={styles.stateTitle}>We couldn&apos;t load your skills</Text>
            <Text style={styles.stateText}>
              {error instanceof Error ? error.message : 'Please try again.'}
            </Text>
            <Pressable style={styles.retryButton} onPress={() => void refetch()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : visibleLibrary.length === 0 ? (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.muted} name="search-outline" size={24} />
            <Text style={styles.stateTitle}>No skills found</Text>
            <Text style={styles.stateText}>Try another name or category.</Text>
          </View>
        ) : (
          visibleLibrary.map((skill) => {
            const isProfileSkill = profileSkillItems.some(
              (item) => item.name.toLowerCase() === skill.name.toLowerCase(),
            );
            const isSelected = selected.some((item) => item.id === skill.id);
            return (
              <Pressable
                key={skill.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected, disabled: isProfileSkill }}
                style={[
                  styles.libraryCard,
                  isSelected && styles.libraryCardSelected,
                  isProfileSkill && styles.libraryCardDisabled,
                ]}
                onPress={() => toggleSelection(skill)}
              >
                <View style={styles.libraryText}>
                  <Text style={styles.libraryName}>{skill.name}</Text>
                  <Text style={styles.libraryCategory}>{skill.category}</Text>
                  {skill.associatedUsers ? (
                    <Text style={styles.associatedUsers}>
                      {skill.associatedUsers} SEN users
                    </Text>
                  ) : null}
                </View>
                {isProfileSkill ? (
                  <Text style={styles.profileBadge}>Added</Text>
                ) : (
                  <Ionicons
                    color={isSelected ? AuthColors.primary : AuthColors.muted}
                    name={isSelected ? 'checkbox' : 'square-outline'}
                    size={24}
                  />
                )}
              </Pressable>
            );
          })
        )}

        <Pressable
          accessibilityRole="button"
          style={styles.customButton}
          onPress={() => {
            setFormError(null);
            setCustomVisible(true);
          }}
        >
          <Ionicons color={AuthColors.primary} name="add-circle-outline" size={20} />
          <Text style={styles.customButtonText}>Can&apos;t find your skill? Add a custom skill</Text>
        </Pressable>

        {selected.length > 0 ? (
          <>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Selected skills</Text>
              <Text style={styles.resultCount}>{selected.length}</Text>
            </View>
            {selected.map((skill) => (
              <View key={skill.id} style={styles.selectedCard}>
                <View style={styles.selectedHeading}>
                  <View style={styles.libraryText}>
                    <Text style={styles.libraryName}>{skill.name}</Text>
                    <Text style={styles.libraryCategory}>{skill.category}</Text>
                  </View>
                  <Pressable
                    accessibilityLabel={`Remove ${skill.name}`}
                    hitSlop={8}
                    onPress={() =>
                      setSelected((current) =>
                        current.filter((item) => item.id !== skill.id),
                      )
                    }
                  >
                    <Ionicons color={AuthColors.secondary} name="close-circle" size={21} />
                  </Pressable>
                </View>
                <Text style={styles.experienceLabel}>Years of experience</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.experienceRow}
                >
                  {EXPERIENCE_OPTIONS.map((option) => {
                    const isSelected =
                      skill.experienceYears === option.years &&
                      skill.experienceMonths === option.months;
                    return (
                      <Pressable
                        key={option.label}
                        accessibilityRole="button"
                        style={[
                          styles.experienceChip,
                          isSelected && styles.experienceChipSelected,
                        ]}
                        onPress={() =>
                          setExperience(skill.id, option.years, option.months)
                        }
                      >
                        <Text
                          style={[
                            styles.experienceText,
                            isSelected && styles.experienceTextSelected,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ))}
          </>
        ) : null}

        {profileSkillItems.length > 0 ? (
          <>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Your skills</Text>
              <Text style={styles.resultCount}>{profileSkillItems.length}</Text>
            </View>
            {profileSkillItems.map((skill) => (
              <View key={skill.id} style={styles.profileSkillCard}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.profileSkillLink}
                  onPress={() =>
                    router.push({
                      pathname: '/skills/[skillId]',
                      params: { skillId: skill.skillId, userId: user?.id ?? '' },
                    })
                  }
                >
                  <View style={styles.libraryText}>
                    <Text style={styles.libraryName}>{skill.name}</Text>
                    <Text style={styles.libraryCategory}>{skill.category}</Text>
                  </View>
                  <Ionicons color={AuthColors.muted} name="chevron-forward" size={17} />
                </Pressable>
                <View style={styles.profileMeta}>
                  <Text style={styles.profileMetaText}>
                    {skill.status ?? 'Learning'}
                  </Text>
                  <Text style={styles.profileMetaText}>
                    {skill.experienceYears > 0
                      ? `${skill.experienceYears}y`
                      : skill.experienceMonths > 0
                        ? `${skill.experienceMonths}mo`
                        : 'New skill'}
                  </Text>
                  <Text style={styles.profileMetaText}>
                    {skill.evidenceCount} evidence
                  </Text>
                  <Pressable
                    accessibilityLabel={`Remove ${skill.name}`}
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => removeProfileSkill(skill.id)}
                  >
                    <Ionicons color="#A33B2B" name="trash-outline" size={18} />
                  </Pressable>
                </View>
              </View>
            ))}
          </>
        ) : (
          <View style={styles.emptyPanel}>
            <Ionicons color={AuthColors.primary} name="sparkles-outline" size={24} />
            <Text style={styles.emptyTitle}>Your skills tell your story</Text>
            <Text style={styles.emptyDescription}>
              Select skills above and add them to build your profile.
            </Text>
          </View>
        )}

        {!customVisible && formError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={newSelectionCount === 0 || isAdding}
          style={[
            styles.addButton,
            (newSelectionCount === 0 || isAdding) && styles.addButtonDisabled,
          ]}
          onPress={addSelectedSkills}
        >
          {isAdding ? (
            <ActivityIndicator color={AuthColors.card} />
          ) : (
            <Text style={styles.addButtonText}>
              Add Skills{newSelectionCount > 0 ? ` (${newSelectionCount})` : ''}
            </Text>
          )}
        </Pressable>
      </ScrollView>

      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        transparent
        visible={customVisible}
        onRequestClose={() => setCustomVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add a custom skill</Text>
              <Pressable
                accessibilityLabel="Close"
                hitSlop={8}
                onPress={() => setCustomVisible(false)}
              >
                <Ionicons color={AuthColors.text} name="close" size={22} />
              </Pressable>
            </View>

            <Text style={styles.label}>Skill name *</Text>
            <TextInput
              autoCapitalize="words"
              maxLength={60}
              placeholder="Enter skill name"
              placeholderTextColor={AuthColors.muted}
              style={styles.formInput}
              value={customName}
              onChangeText={(value) => {
                setCustomName(value);
                setFormError(null);
              }}
            />

            <Text style={styles.label}>Category *</Text>
            <View style={styles.categoryGrid}>
              {SKILL_CATEGORIES.map((item) => (
                <CategoryChip
                  key={item}
                  label={item}
                  selected={customCategory === item}
                  onPress={() => setCustomCategory(item)}
                />
              ))}
            </View>

            {formError ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={isAdding}
              style={styles.modalSubmit}
              onPress={() => void submitCustomSkill()}
            >
              {isAdding ? (
                <ActivityIndicator color={AuthColors.card} />
              ) : (
                <Text style={styles.addButtonText}>Create & Select</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function OverviewStat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.overviewStat}>
      <Text style={styles.overviewValue}>{value}</Text>
      <Text style={styles.overviewLabel}>{label}</Text>
    </View>
  );
}

function CategoryChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.categoryChip, selected && styles.categoryChipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: AuthColors.background, flex: 1 },
  content: {
    alignSelf: 'center',
    maxWidth: 560,
    paddingBottom: 32,
    paddingHorizontal: 20,
    paddingTop: 7,
    width: '100%',
  },
  introduction: { marginBottom: 16 },
  title: { color: AuthColors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: AuthColors.primary, fontSize: 14, fontWeight: '700', marginTop: 7 },
  description: { color: AuthColors.secondary, fontSize: 12, lineHeight: 18, marginTop: 5 },
  feedback: {
    alignItems: 'center',
    backgroundColor: '#F8EEE8',
    borderColor: '#EAD1C5',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  feedbackText: { color: AuthColors.primary, flex: 1, fontSize: 11, fontWeight: '600' },
  overviewCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 20,
    paddingVertical: 14,
  },
  overviewStat: { alignItems: 'center', flex: 1 },
  overviewValue: { color: AuthColors.text, fontSize: 18, fontWeight: '800' },
  overviewLabel: { color: AuthColors.secondary, fontSize: 9, marginTop: 3 },
  overviewDivider: { backgroundColor: AuthColors.border, width: 1 },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 20,
  },
  sectionTitle: { color: AuthColors.text, fontSize: 17, fontWeight: '800' },
  resultCount: { color: AuthColors.secondary, fontSize: 11, fontWeight: '700' },
  searchBox: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 48,
    paddingHorizontal: 13,
  },
  searchInput: { color: AuthColors.text, flex: 1, fontSize: 13, paddingHorizontal: 10 },
  categoryRow: { gap: 8, paddingBottom: 12, paddingTop: 10 },
  categoryChip: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 12,
  },
  categoryChipSelected: { backgroundColor: '#F8EEE8', borderColor: AuthColors.primary },
  categoryText: { color: AuthColors.secondary, fontSize: 10, fontWeight: '600' },
  categoryTextSelected: { color: AuthColors.primary },
  libraryCard: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    minHeight: 70,
    paddingHorizontal: 14,
  },
  libraryCardSelected: { backgroundColor: '#FFF9F5', borderColor: AuthColors.primary },
  libraryCardDisabled: { opacity: 0.58 },
  libraryText: { flex: 1 },
  libraryName: { color: AuthColors.text, fontSize: 13, fontWeight: '700' },
  libraryCategory: { color: AuthColors.primary, fontSize: 10, marginTop: 3 },
  associatedUsers: { color: AuthColors.secondary, fontSize: 9, marginTop: 4 },
  profileBadge: { color: AuthColors.secondary, fontSize: 9, fontWeight: '700' },
  customButton: {
    alignItems: 'center',
    backgroundColor: '#FAF9F5',
    borderColor: AuthColors.border,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 7,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  customButtonText: { color: AuthColors.primary, fontSize: 11, fontWeight: '700' },
  selectedCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    padding: 12,
  },
  selectedHeading: { alignItems: 'center', flexDirection: 'row' },
  experienceLabel: { color: AuthColors.secondary, fontSize: 9, marginTop: 10 },
  experienceRow: { gap: 7, paddingTop: 7 },
  experienceChip: {
    borderColor: AuthColors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  experienceChipSelected: { backgroundColor: '#F8EEE8', borderColor: AuthColors.primary },
  experienceText: { color: AuthColors.secondary, fontSize: 9 },
  experienceTextSelected: { color: AuthColors.primary, fontWeight: '700' },
  profileSkillCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  profileSkillLink: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 56,
  },
  profileMeta: {
    alignItems: 'center',
    borderTopColor: AuthColors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 9,
    minHeight: 38,
  },
  profileMetaText: { color: AuthColors.secondary, flex: 1, fontSize: 9 },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 18,
  },
  stateTitle: { color: AuthColors.text, fontSize: 13, fontWeight: '700', marginTop: 8 },
  stateText: { color: AuthColors.secondary, fontSize: 10, marginTop: 5, textAlign: 'center' },
  retryButton: {
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retryText: { color: AuthColors.primary, fontSize: 10, fontWeight: '700' },
  emptyPanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 8,
    padding: 22,
  },
  emptyTitle: { color: AuthColors.text, fontSize: 14, fontWeight: '700', marginTop: 9 },
  emptyDescription: {
    color: AuthColors.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
    textAlign: 'center',
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 11,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 50,
  },
  addButtonDisabled: { opacity: 0.45 },
  addButtonText: { color: AuthColors.card, fontSize: 12, fontWeight: '800' },
  modalBackdrop: {
    backgroundColor: 'rgba(38, 37, 33, 0.38)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: AuthColors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 28,
    paddingHorizontal: 20,
    paddingTop: 17,
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalTitle: { color: AuthColors.text, fontSize: 17, fontWeight: '800' },
  label: { color: AuthColors.text, fontSize: 11, fontWeight: '700', marginBottom: 8, marginTop: 16 },
  formInput: {
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    color: AuthColors.text,
    fontSize: 13,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  errorBanner: { backgroundColor: '#FAEEEA', borderRadius: 9, marginTop: 12, padding: 10 },
  errorText: { color: '#8E3226', fontSize: 10, lineHeight: 15 },
  modalSubmit: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 48,
  },
});
