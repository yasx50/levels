import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthColors } from '@/constants/theme';
import { useAppBack } from '@/hooks/useAppBack';
import { useAuth } from '@/context/AuthContext';
import { useCreateEvidence } from '@/hooks/useEvidence';
import { useUserSkills } from '@/hooks/useSkills';
import type {
  EvidenceFileInput,
  EvidenceType,
  EvidenceVisibility,
} from '@/services/evidence';
import { EVIDENCE_TYPES } from '@/services/evidence';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const TYPE_LABELS: Record<EvidenceType, string> = {
  PROJECT: 'Project',
  CERTIFICATE: 'Certificate',
  RESEARCH: 'Research',
  INTERNSHIP: 'Internship',
  JOB: 'Job Experience',
  PORTFOLIO: 'Portfolio',
  ACHIEVEMENT: 'Achievement',
};

const VISIBILITY_OPTIONS: {
  value: EvidenceVisibility;
  title: string;
  description: string;
}[] = [
  {
    value: 'PUBLIC',
    title: 'Public',
    description: 'Visible to everyone who can access public profiles.',
  },
  {
    value: 'CONNECTIONS_ONLY',
    title: 'Connections only',
    description: 'Visible to your accepted connections.',
  },
  {
    value: 'PRIVATE',
    title: 'Private',
    description: 'Visible only to you.',
  },
];

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? '';
}

function getMimeType(asset: DocumentPicker.DocumentPickerAsset) {
  const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
  return asset.mimeType?.toLowerCase() || FILE_TYPES[extension] || '';
}

function formatFileSize(size: number) {
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  if (size >= 1024) return `${Math.ceil(size / 1024)} KB`;
  return `${size} bytes`;
}

function parseDate(value: string) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
    ? null
    : parsed;
}

export default function AddEvidence() {
  const goBack = useAppBack('/(tabs)/home');
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    skillId?: string | string[];
    userSkillId?: string | string[];
    previous?: string | string[];
  }>();
  const skillIdParam = getSingleParam(params.skillId);
  const userSkillIdParam = getSingleParam(params.userSkillId);
  const previousLabel = getSingleParam(params.previous) || 'Profile';
  const skillsQuery = useUserSkills(user?.id ?? '');
  const createMutation = useCreateEvidence();
  const [selectedUserSkillId, setSelectedUserSkillId] = useState(userSkillIdParam);
  const [type, setType] = useState<EvidenceType>('PROJECT');
  const [title, setTitle] = useState('');
  const [contribution, setContribution] = useState('');
  const [outcome, setOutcome] = useState('');
  const [organization, setOrganization] = useState('');
  const [url, setUrl] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [visibility, setVisibility] = useState<EvidenceVisibility>('PUBLIC');
  const [allowAcknowledgements, setAllowAcknowledgements] = useState(true);
  const [file, setFile] = useState<EvidenceFileInput | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  const selectedSkill = useMemo(
    () =>
      skillsQuery.data?.find((item) => item.id === selectedUserSkillId) ??
      skillsQuery.data?.find((item) => item.skillId === skillIdParam),
    [selectedUserSkillId, skillIdParam, skillsQuery.data],
  );
  const isSubmitting = createMutation.isPending;

  const chooseFile = async () => {
    setFormError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const mimeType = getMimeType(asset);
      if (!Object.values(FILE_TYPES).includes(mimeType)) {
        setFormError('Choose a PDF, JPEG, PNG, or WebP file.');
        return;
      }
      const size = asset.size ?? asset.file?.size ?? 0;
      if (size > MAX_FILE_SIZE) {
        setFormError('Supporting files must be 10 MB or smaller.');
        return;
      }
      setFile({
        uri: asset.uri,
        name: asset.name,
        mimeType,
        size,
        ...(asset.file ? { file: asset.file } : {}),
      });
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Unable to select a supporting file.',
      );
    }
  };

  const submit = async () => {
    setFormError(null);
    const trimmedTitle = title.trim();
    const trimmedContribution = contribution.trim();
    const trimmedOutcome = outcome.trim();
    const trimmedOrganization = organization.trim();
    const trimmedUrl = url.trim();

    if (!selectedSkill) {
      setFormError('Select one of your existing skills.');
      return;
    }
    if (!trimmedTitle || trimmedTitle.length > 150) {
      setFormError('Enter a project or evidence name of 1–150 characters.');
      return;
    }
    if (!trimmedContribution) {
      setFormError('Describe the contribution you made.');
      return;
    }
    const description = [
      `Contribution\n${trimmedContribution}`,
      ...(trimmedOutcome ? [`Outcome\n${trimmedOutcome}`] : []),
    ].join('\n\n');
    if (description.length > 5000) {
      setFormError('The combined contribution and outcome must be 5,000 characters or fewer.');
      return;
    }
    if (trimmedOrganization.length > 200) {
      setFormError('Organization names must be 200 characters or fewer.');
      return;
    }
    if (trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          throw new Error();
        }
      } catch {
        setFormError('Enter a valid http or https project URL.');
        return;
      }
      if (trimmedUrl.length > 2048) {
        setFormError('Project URLs must be 2,048 characters or fewer.');
        return;
      }
    }
    if (startDate && !parseDate(startDate)) {
      setFormError('Enter the start date in YYYY-MM-DD format.');
      return;
    }
    if (endDate && !parseDate(endDate)) {
      setFormError('Enter the end date in YYYY-MM-DD format.');
      return;
    }
    const parsedStart = startDate ? parseDate(startDate) : null;
    const parsedEnd = endDate ? parseDate(endDate) : null;
    if (parsedStart && parsedEnd && parsedEnd < parsedStart) {
      setFormError('The end date cannot be earlier than the start date.');
      return;
    }

    try {
      const result = await createMutation.mutateAsync({
        userSkillId: selectedSkill.id,
        type,
        title: trimmedTitle,
        description,
        ...(trimmedOrganization ? { organization: trimmedOrganization } : {}),
        ...(trimmedUrl ? { url: trimmedUrl } : {}),
        ...(startDate ? { startDate: `${startDate}T00:00:00.000Z` } : {}),
        ...(endDate ? { endDate: `${endDate}T00:00:00.000Z` } : {}),
        visibility,
        allowAcknowledgements,
        ...(file ? { file } : {}),
      });

      Alert.alert(
        'Evidence published',
        'Your evidence has been added to the selected skill.',
        [
          {
            text: 'Continue',
            onPress: () => {
              router.replace({
                pathname: '/skills/[skillId]',
                params: {
                  skillId: selectedSkill.skillId,
                  userId: result.evidence.userId,
                },
              });
            },
          },
        ],
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'We could not publish your evidence. Your entries are still here; try again.',
      );
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable
              accessibilityLabel={`Go back to ${previousLabel}`}
              accessibilityRole="button"
              hitSlop={8}
              style={styles.backButton}
              onPress={goBack}
            >
              <Ionicons color={AuthColors.text} name="arrow-back" size={19} />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={styles.previousLabel}>{previousLabel}</Text>
              <Text style={styles.headerTitle}>Add Evidence</Text>
            </View>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.name ?? 'S')
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0] ?? '')
                  .join('')
                  .toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.intro}>
            <Text style={styles.introTitle}>Make your progress visible</Text>
            <Text style={styles.introBody}>
              Choose the kind of proof that best tells the story.
            </Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.label}>Evidence type</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.typeList}
              showsHorizontalScrollIndicator={false}
            >
              {EVIDENCE_TYPES.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === item }}
                  style={[styles.typeChip, type === item && styles.selectedTypeChip]}
                  onPress={() => setType(item)}
                >
                  <Text style={[styles.typeText, type === item && styles.selectedTypeText]}>
                    {TYPE_LABELS[item]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>Associated skill</Text>
            {skillsQuery.isPending ? (
              <View style={styles.inlineState}>
                <ActivityIndicator color={AuthColors.primary} size="small" />
                <Text style={styles.helper}>Loading your skills...</Text>
              </View>
            ) : skillsQuery.error ? (
              <View style={styles.emptySkills}>
                <Text style={styles.errorText}>
                  {skillsQuery.error instanceof Error
                    ? skillsQuery.error.message
                    : 'Your skills could not be loaded.'}
                </Text>
                <Pressable accessibilityRole="button" onPress={() => void skillsQuery.refetch()}>
                  <Text style={styles.linkText}>Try again</Text>
                </Pressable>
              </View>
            ) : skillsQuery.data?.length ? (
              <View style={styles.skillList}>
                {skillsQuery.data.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selectedSkill?.id === item.id }}
                    style={[
                      styles.skillOption,
                      selectedSkill?.id === item.id && styles.selectedSkillOption,
                    ]}
                    onPress={() => setSelectedUserSkillId(item.id)}
                  >
                    <View style={styles.skillCopy}>
                      <Text style={styles.skillName}>{item.skill.name}</Text>
                      <Text style={styles.helper}>{item.skill.category ?? 'Skill'}</Text>
                    </View>
                    <Ionicons
                      color={
                        selectedSkill?.id === item.id
                          ? AuthColors.primary
                          : AuthColors.muted
                      }
                      name={
                        selectedSkill?.id === item.id
                          ? 'radio-button-on'
                          : 'radio-button-off'
                      }
                      size={19}
                    />
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={styles.emptySkills}>
                <Text style={styles.helper}>
                  You haven&apos;t added any skills yet. Add a skill before publishing evidence.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.addSkillButton}
                  onPress={() => router.push('/skills/add')}
                >
                  <Text style={styles.linkText}>Add a skill</Text>
                  <Ionicons color={AuthColors.primary} name="arrow-forward" size={14} />
                </Pressable>
              </View>
            )}

            <Text style={styles.label}>Project / evidence name</Text>
            <TextInput
              maxLength={150}
              placeholder="Enter a recognizable name for your work."
              placeholderTextColor={AuthColors.muted}
              style={styles.input}
              value={title}
              onChangeText={setTitle}
            />
            <Text style={styles.helper}>Use the name people will recognize.</Text>

            <Text style={styles.label}>What did you do?</Text>
            <TextInput
              multiline
              maxLength={5000}
              placeholder="Describe your contribution, responsibilities, and the work you completed."
              placeholderTextColor={AuthColors.muted}
              style={[styles.input, styles.multiline]}
              textAlignVertical="top"
              value={contribution}
              onChangeText={setContribution}
            />

            <Text style={styles.label}>What changed?</Text>
            <TextInput
              multiline
              maxLength={5000}
              placeholder="Describe the measurable outcome or impact of your work."
              placeholderTextColor={AuthColors.muted}
              style={[styles.input, styles.multiline]}
              textAlignVertical="top"
              value={outcome}
              onChangeText={setOutcome}
            />
            <Text style={styles.helper}>
              Contribution and outcome are saved together in the supported description field.
            </Text>

            <Text style={styles.label}>Organization (optional)</Text>
            <TextInput
              maxLength={200}
              placeholder="e.g. Acme Technologies"
              placeholderTextColor={AuthColors.muted}
              style={styles.input}
              value={organization}
              onChangeText={setOrganization}
            />

            <Text style={styles.label}>Project URL (optional)</Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={2048}
              placeholder="https://"
              placeholderTextColor={AuthColors.muted}
              style={styles.input}
              value={url}
              onChangeText={setUrl}
            />

            <View style={styles.dateRow}>
              <View style={styles.dateField}>
                <Text style={styles.label}>Start date</Text>
                <TextInput
                  autoCapitalize="none"
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={AuthColors.muted}
                  style={styles.input}
                  value={startDate}
                  onChangeText={setStartDate}
                />
              </View>
              <View style={styles.dateField}>
                <Text style={styles.label}>End date</Text>
                <TextInput
                  autoCapitalize="none"
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={AuthColors.muted}
                  style={styles.input}
                  value={endDate}
                  onChangeText={setEndDate}
                />
              </View>
            </View>

            <Text style={styles.label}>Supporting file (optional)</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              style={styles.filePicker}
              onPress={() => void chooseFile()}
            >
              <Ionicons color={AuthColors.primary} name="cloud-upload-outline" size={19} />
              <Text style={styles.filePickerText}>
                {file ? 'Replace supporting file' : 'Add supporting file'}
              </Text>
            </Pressable>
            {file ? (
              <View style={styles.fileRow}>
                <View style={styles.fileDetails}>
                  <Text numberOfLines={1} style={styles.fileName}>{file.name}</Text>
                  <Text style={styles.helper}>
                    {file.size ? formatFileSize(file.size) : 'Size checked by server'}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Remove supporting file"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setFile(undefined)}
                >
                  <Ionicons color={AuthColors.secondary} name="close-circle-outline" size={20} />
                </Pressable>
              </View>
            ) : (
              <Text style={styles.helper}>PDF, JPEG, PNG, or WebP · up to 10 MB</Text>
            )}

            <Text style={styles.label}>Who can see this evidence?</Text>
            {VISIBILITY_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: visibility === option.value }}
                style={styles.visibilityOption}
                onPress={() => setVisibility(option.value)}
              >
                <View style={styles.visibilityCopy}>
                  <Text style={styles.skillName}>{option.title}</Text>
                  <Text style={styles.helper}>{option.description}</Text>
                </View>
                <Ionicons
                  color={visibility === option.value ? AuthColors.primary : AuthColors.muted}
                  name={visibility === option.value ? 'radio-button-on' : 'radio-button-off'}
                  size={19}
                />
              </Pressable>
            ))}

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.skillName}>Invite acknowledgements</Text>
                <Text style={styles.helper}>
                  People who worked with you can confirm what they saw.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Allow acknowledgements for this evidence"
                trackColor={{ false: AuthColors.border, true: '#E8B69D' }}
                thumbColor={allowAcknowledgements ? AuthColors.primary : '#F4F3EF'}
                value={allowAcknowledgements}
                onValueChange={setAllowAcknowledgements}
              />
            </View>

            {formError ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <Ionicons color={AuthColors.primary} name="alert-circle-outline" size={17} />
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting || !skillsQuery.data?.length}
              style={({ pressed }) => [
                styles.submitButton,
                (pressed || isSubmitting || !skillsQuery.data?.length) && styles.disabled,
              ]}
              onPress={() => void submit()}
            >
              {isSubmitting ? (
                <>
                  <ActivityIndicator color={AuthColors.card} size="small" />
                  <Text style={styles.submitText}>Uploading and publishing...</Text>
                </>
              ) : (
                <>
                  <Text style={styles.submitText}>Publish Evidence</Text>
                  <Ionicons color={AuthColors.card} name="arrow-forward" size={16} />
                </>
              )}
            </Pressable>
            {selectedSkill ? (
              <Text style={styles.footerCopy}>
                Evidence will be added to {selectedSkill.skill.name}. It will remain unverified
                until reviewed.
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: AuthColors.background,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    maxWidth: 620,
    paddingBottom: 28,
    paddingHorizontal: 18,
    width: '100%',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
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
  headerCopy: {
    flex: 1,
  },
  previousLabel: {
    color: AuthColors.secondary,
    fontSize: 9,
  },
  headerTitle: {
    color: AuthColors.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 1,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#F1E8DF',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  avatarText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  intro: {
    marginBottom: 13,
    marginTop: 8,
  },
  introTitle: {
    color: AuthColors.text,
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  introBody: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  formCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  label: {
    color: AuthColors.text,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 14,
  },
  typeList: {
    gap: 7,
    paddingVertical: 2,
  },
  typeChip: {
    backgroundColor: AuthColors.background,
    borderColor: AuthColors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedTypeChip: {
    backgroundColor: '#F8EEE8',
    borderColor: AuthColors.primary,
  },
  typeText: {
    color: AuthColors.secondary,
    fontSize: 10,
    fontWeight: '600',
  },
  selectedTypeText: {
    color: AuthColors.primary,
  },
  skillList: {
    gap: 7,
  },
  skillOption: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  selectedSkillOption: {
    backgroundColor: '#FCF7F2',
    borderColor: AuthColors.primary,
  },
  skillCopy: {
    flex: 1,
  },
  skillName: {
    color: AuthColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  helper: {
    color: AuthColors.secondary,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 3,
  },
  inlineState: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 10,
  },
  emptySkills: {
    backgroundColor: AuthColors.background,
    borderRadius: 10,
    padding: 12,
  },
  addSkillButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  linkText: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  input: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    color: AuthColors.text,
    fontSize: 12,
    minHeight: 43,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  multiline: {
    minHeight: 95,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateField: {
    flex: 1,
  },
  filePicker: {
    alignItems: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderStyle: 'dashed',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 45,
  },
  filePickerText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  fileRow: {
    alignItems: 'center',
    backgroundColor: AuthColors.background,
    borderRadius: 8,
    flexDirection: 'row',
    marginTop: 8,
    padding: 10,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  visibilityOption: {
    alignItems: 'center',
    borderBottomColor: AuthColors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
  },
  visibilityCopy: {
    flex: 1,
  },
  toggleRow: {
    alignItems: 'center',
    borderBottomColor: AuthColors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 13,
  },
  toggleCopy: {
    flex: 1,
  },
  errorBanner: {
    alignItems: 'flex-start',
    backgroundColor: '#FFF5F1',
    borderRadius: 9,
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    padding: 10,
  },
  errorText: {
    color: AuthColors.primary,
    flex: 1,
    fontSize: 10,
    lineHeight: 15,
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 47,
  },
  submitText: {
    color: AuthColors.card,
    fontSize: 12,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.6,
  },
  footerCopy: {
    color: AuthColors.secondary,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 9,
    textAlign: 'center',
  },
});
