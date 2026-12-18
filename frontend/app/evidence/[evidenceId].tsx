import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthColors } from '@/constants/theme';
import { useAppBack } from '@/hooks/useAppBack';
import { useAuth } from '@/context/AuthContext';
import {
  useAcknowledgeEvidence,
  useEvidenceAcknowledgements,
  useEvidenceDetail,
} from '@/hooks/useEvidence';
import { ApiError } from '@/services/api';
import type { EvidenceAcknowledgement } from '@/services/evidence';

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? '';
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase() || 'S';
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
}

function fileNameFromUrl(value: string) {
  try {
    const url = new URL(value);
    const publicId = url.searchParams.get('public_id');
    const format = url.searchParams.get('format');
    const name = publicId
      ? `${decodeURIComponent(publicId).split('/').pop() ?? ''}${format ? `.${format}` : ''}`
      : decodeURIComponent(url.pathname.split('/').pop() ?? '');
    return name || 'Supporting file';
  } catch {
    return 'Supporting file';
  }
}

function fileTypeFromUrl(value: string) {
  const extension = fileNameFromUrl(value).split('.').pop()?.toUpperCase();
  return extension && extension !== fileNameFromUrl(value)
    ? `${extension} file`
    : 'Supporting file';
}

export default function EvidenceDetail() {
  const goBack = useAppBack('/(tabs)/home');
  const { user } = useAuth();
  const evidenceId = getSingleParam(
    useLocalSearchParams<{ evidenceId?: string | string[] }>().evidenceId,
  );
  const evidenceQuery = useEvidenceDetail(evidenceId);
  const evidence = evidenceQuery.data;
  const acknowledgementsQuery = useEvidenceAcknowledgements(
    evidenceId,
    Boolean(evidence),
  );
  const acknowledgeMutation = useAcknowledgeEvidence();
  const [reason, setReason] = useState('');
  const [acknowledgementError, setAcknowledgementError] = useState<string | null>(null);

  const isOwner = Boolean(user?.id && evidence?.userId === user.id);
  const ackData = acknowledgementsQuery.data;

  const openUrl = async (value: string) => {
    try {
      await Linking.openURL(value);
    } catch (error) {
      Alert.alert(
        'Unable to open link',
        error instanceof Error ? error.message : 'This link could not be opened.',
      );
    }
  };

  const submitAcknowledgement = async () => {
    if (!evidence || !user?.id || isOwner || !ackData?.eligible) return;
    setAcknowledgementError(null);
    try {
      await acknowledgeMutation.mutateAsync({
        evidenceId: evidence.id,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      setReason('');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setAcknowledgementError('You have already acknowledged this skill.');
      } else {
        setAcknowledgementError(
          error instanceof Error
            ? error.message
            : 'Your acknowledgement could not be saved. Please try again.',
        );
      }
      await acknowledgementsQuery.refetch();
    }
  };

  const openProfile = (userId: string) => {
    router.push({ pathname: '/users/[userId]', params: { userId } });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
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
          <View style={styles.headerCopy}>
            <Text style={styles.previousLabel}>Evidence</Text>
            <Text style={styles.topTitle}>Evidence</Text>
          </View>
          <View style={styles.viewerAvatar}>
            <Text style={styles.viewerInitials}>
              {getInitials(user?.name ?? 'SEN')}
            </Text>
          </View>
        </View>

        {evidenceQuery.isPending ? (
          <StatePanel>
            <ActivityIndicator color={AuthColors.primary} />
            <Text style={styles.stateText}>Loading evidence...</Text>
          </StatePanel>
        ) : evidenceQuery.error ? (
          <StatePanel>
            <Ionicons
              color={AuthColors.primary}
              name="lock-closed-outline"
              size={24}
            />
            <Text style={styles.stateTitle}>
              {evidenceQuery.error instanceof ApiError &&
              evidenceQuery.error.status === 403
                ? 'This evidence is restricted'
                : evidenceQuery.error instanceof ApiError &&
                    evidenceQuery.error.status === 404
                  ? 'Evidence not found'
                  : 'We couldn’t load this evidence'}
            </Text>
            <Text style={styles.stateText}>
              {evidenceQuery.error instanceof Error
                ? evidenceQuery.error.message
                : 'Please try again.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void evidenceQuery.refetch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </StatePanel>
        ) : evidence ? (
          <>
            <View style={styles.context}>
              <Text style={styles.eyebrow}>A COLLABORATOR&apos;S WORK</Text>
              <Text style={styles.title}>{evidence.title}</Text>
            </View>

            <View style={styles.ownerCard}>
              <Pressable
                accessibilityRole="button"
                style={styles.ownerRow}
                onPress={() => openProfile(evidence.user.id)}
              >
                <View style={styles.ownerAvatar}>
                  {evidence.user.avatarUrl ? (
                    <Image
                      accessibilityLabel={`${evidence.user.name}'s profile picture`}
                      source={{ uri: evidence.user.avatarUrl }}
                      style={styles.ownerImage}
                    />
                  ) : (
                    <Text style={styles.ownerInitials}>
                      {getInitials(evidence.user.name)}
                    </Text>
                  )}
                </View>
                <View style={styles.ownerCopy}>
                  <Text style={styles.ownerName}>{evidence.user.name}</Text>
                  <Text style={styles.ownerMeta}>
                    {[evidence.user.role || evidence.user.field, `Level ${evidence.user.levelNumber}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Ionicons color={AuthColors.muted} name="chevron-forward" size={17} />
              </Pressable>
              <View style={styles.metadataRow}>
                <Text style={styles.metadataText}>
                  Posted {formatDate(evidence.createdAt)}
                </Text>
                <Text style={styles.metadataText}>
                  {evidence.type.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())} evidence
                </Text>
              </View>
              {evidence.userSkill ? (
                <Pressable
                  accessibilityRole="button"
                  style={styles.skillTag}
                  onPress={() => router.push({
                    pathname: '/skills/[skillId]',
                    params: {
                      skillId: evidence.userSkill?.skillId ?? '',
                      userId: evidence.userId,
                    },
                  })}
                >
                  <Ionicons color={AuthColors.primary} name="ribbon-outline" size={14} />
                  <Text style={styles.skillText}>
                    {evidence.userSkill.skill.name}
                    {evidence.userSkill.skill.category
                      ? ` · ${evidence.userSkill.skill.category}`
                      : ''}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.sectionTitle}>Contribution</Text>
              {evidence.description ? (
                <Text style={styles.description}>{evidence.description}</Text>
              ) : (
                <Text style={styles.secondaryText}>No description was provided.</Text>
              )}
              {evidence.organization ? (
                <Metadata label="Organization" value={evidence.organization} />
              ) : null}
              {evidence.startDate || evidence.endDate ? (
                <Metadata
                  label="Dates"
                  value={[
                    evidence.startDate ? formatDate(evidence.startDate) : null,
                    evidence.endDate ? formatDate(evidence.endDate) : null,
                  ]
                    .filter(Boolean)
                    .join(' – ')}
                />
              ) : null}
              <Metadata
                label="Verification"
                value={evidence.verificationStatus.toLowerCase()}
              />
            </View>

            {evidence.fileUrl || evidence.url ? (
              <View style={styles.detailCard}>
                <Text style={styles.sectionTitle}>Supporting materials</Text>
                {evidence.fileUrl ? (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.attachmentRow}
                    onPress={() => void openUrl(evidence.fileUrl!)}
                  >
                    <View style={styles.attachmentIcon}>
                      <Ionicons
                        color={AuthColors.primary}
                        name="document-attach-outline"
                        size={18}
                      />
                    </View>
                    <View style={styles.attachmentCopy}>
                      <Text numberOfLines={1} style={styles.attachmentName}>
                        {fileNameFromUrl(evidence.fileUrl)}
                      </Text>
                      <Text style={styles.secondaryText}>
                        {fileTypeFromUrl(evidence.fileUrl)}
                      </Text>
                    </View>
                    <Ionicons color={AuthColors.primary} name="open-outline" size={17} />
                  </Pressable>
                ) : null}
                {evidence.url ? (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.linkRow}
                    onPress={() => void openUrl(evidence.url!)}
                  >
                    <Ionicons color={AuthColors.primary} name="link-outline" size={17} />
                    <Text numberOfLines={1} style={styles.linkText}>{evidence.url}</Text>
                    <Ionicons color={AuthColors.primary} name="open-outline" size={16} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {isOwner ? (
              <View style={styles.noticeCard}>
                <Ionicons color={AuthColors.primary} name="people-outline" size={18} />
                <Text style={styles.noticeText}>
                  This is your evidence. Other people can acknowledge your contribution.
                </Text>
              </View>
            ) : evidence.allowAcknowledgements && evidence.userSkill ? (
              <View style={styles.detailCard}>
                <Text style={styles.sectionTitle}>Your acknowledgement</Text>
                <Text style={styles.secondaryText}>
                  Confirm what you saw or contributed. Your name will appear with this evidence.
                </Text>
                {acknowledgementsQuery.isPending ? (
                  <View style={styles.inlineState}>
                    <ActivityIndicator color={AuthColors.primary} size="small" />
                    <Text style={styles.secondaryText}>Checking acknowledgement status...</Text>
                  </View>
                ) : acknowledgementsQuery.error ? (
                  <View style={styles.inlineError}>
                    <Text style={styles.errorText}>
                      {acknowledgementsQuery.error instanceof Error
                        ? acknowledgementsQuery.error.message
                        : 'Acknowledgements could not be loaded.'}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void acknowledgementsQuery.refetch()}
                    >
                      <Text style={styles.retryText}>Try again</Text>
                    </Pressable>
                  </View>
                ) : ackData?.acknowledgedByCurrentUser ? (
                  <View style={styles.acknowledgedBanner}>
                    <Ionicons color="#3F7853" name="checkmark-circle" size={18} />
                    <Text style={styles.acknowledgedText}>
                      You have already acknowledged this skill.
                    </Text>
                  </View>
                ) : ackData?.eligible ? (
                  <>
                    <Text style={styles.label}>
                      Note for {evidence.user.name} (optional)
                    </Text>
                    <TextInput
                      accessibilityLabel={`Optional acknowledgement note for ${evidence.user.name}`}
                      multiline
                      maxLength={1000}
                      placeholder={`Add a note for ${evidence.user.name} (optional)`}
                      placeholderTextColor={AuthColors.muted}
                      style={[styles.input, styles.multiline]}
                      textAlignVertical="top"
                      value={reason}
                      onChangeText={setReason}
                    />
                    {acknowledgementError ? (
                      <Text accessibilityRole="alert" style={styles.errorText}>
                        {acknowledgementError}
                      </Text>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      disabled={acknowledgeMutation.isPending}
                      style={({ pressed }) => [
                        styles.primaryButton,
                        (pressed || acknowledgeMutation.isPending) && styles.disabled,
                      ]}
                      onPress={() => void submitAcknowledgement()}
                    >
                      {acknowledgeMutation.isPending ? (
                        <ActivityIndicator color={AuthColors.card} size="small" />
                      ) : (
                        <>
                          <Text style={styles.primaryButtonText}>
                            Acknowledge this evidence
                          </Text>
                          <Ionicons color={AuthColors.card} name="checkmark" size={17} />
                        </>
                      )}
                    </Pressable>
                  </>
                ) : (
                  <View style={styles.noticeCardInline}>
                    <Ionicons color={AuthColors.secondary} name="information-circle-outline" size={17} />
                    <Text style={styles.secondaryText}>
                      You can acknowledge this skill once. Check its existing acknowledgement activity below.
                    </Text>
                  </View>
                )}
              </View>
            ) : !isOwner ? (
              <View style={styles.noticeCard}>
                <Ionicons color={AuthColors.secondary} name="information-circle-outline" size={18} />
                <Text style={styles.noticeText}>
                  {evidence.userSkill
                    ? 'The owner has disabled acknowledgements for this evidence.'
                    : 'This evidence is not associated with a skill and cannot be acknowledged.'}
                </Text>
              </View>
            ) : null}

            <View style={styles.detailCard}>
              <View style={styles.ackHeading}>
                <Text style={styles.sectionTitle}>Acknowledgement activity</Text>
                {ackData ? (
                  <Text style={styles.countText}>{ackData.count}</Text>
                ) : null}
              </View>
              {acknowledgementsQuery.isPending ? (
                <ActivityIndicator color={AuthColors.primary} size="small" />
              ) : acknowledgementsQuery.error ? (
                <View style={styles.inlineError}>
                  <Text style={styles.errorText}>Acknowledgement activity is unavailable.</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void acknowledgementsQuery.refetch()}
                  >
                    <Text style={styles.retryText}>Try again</Text>
                  </Pressable>
                </View>
              ) : ackData?.acknowledgements.length ? (
                ackData.acknowledgements.map((item) => (
                  <AcknowledgementRow
                    key={item.id}
                    acknowledgement={item}
                    onPress={() => openProfile(item.fromUser.id)}
                  />
                ))
              ) : (
                <Text style={styles.secondaryText}>
                  No one has acknowledged this evidence yet.
                </Text>
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatePanel({ children }: { children: ReactNode }) {
  return <View style={styles.statePanel}>{children}</View>;
}

function Metadata({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metadataLine}>
      <Text style={styles.metadataLabel}>{label}</Text>
      <Text style={styles.metadataValue}>{value}</Text>
    </View>
  );
}

function AcknowledgementRow({
  acknowledgement,
  onPress,
}: {
  acknowledgement: EvidenceAcknowledgement;
  onPress: () => void;
}) {
  const person = acknowledgement.fromUser;
  return (
    <Pressable
      accessibilityRole="button"
      style={styles.acknowledgementRow}
      onPress={onPress}
    >
      <View style={styles.ackAvatar}>
        {person.avatarUrl ? (
          <Image source={{ uri: person.avatarUrl }} style={styles.ackAvatarImage} />
        ) : (
          <Text style={styles.ackInitials}>{getInitials(person.name)}</Text>
        )}
      </View>
      <View style={styles.ackCopy}>
        <Text style={styles.ackName}>{person.name}</Text>
        <Text style={styles.secondaryText}>
          {[person.role || person.field, `Level ${person.levelNumber}`, formatDate(acknowledgement.createdAt)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {acknowledgement.reason ? (
          <Text style={styles.ackReason}>{acknowledgement.reason}</Text>
        ) : null}
      </View>
      <Ionicons color={AuthColors.muted} name="chevron-forward" size={15} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: AuthColors.background,
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    maxWidth: 600,
    paddingBottom: 28,
    paddingHorizontal: 18,
    width: '100%',
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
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
  topTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
  },
  viewerAvatar: {
    alignItems: 'center',
    backgroundColor: '#F1E8DF',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  viewerInitials: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  context: {
    marginBottom: 13,
    marginTop: 7,
  },
  eyebrow: {
    color: AuthColors.primary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  title: {
    color: AuthColors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 5,
  },
  ownerCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 12,
    padding: 13,
  },
  ownerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  ownerAvatar: {
    alignItems: 'center',
    backgroundColor: '#F1E8DF',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 44,
  },
  ownerImage: {
    height: '100%',
    width: '100%',
  },
  ownerInitials: {
    color: AuthColors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  ownerCopy: {
    flex: 1,
  },
  ownerName: {
    color: AuthColors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  ownerMeta: {
    color: AuthColors.secondary,
    fontSize: 9,
    marginTop: 4,
  },
  metadataRow: {
    borderTopColor: AuthColors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 11,
    paddingTop: 9,
  },
  metadataText: {
    color: AuthColors.secondary,
    fontSize: 9,
  },
  skillTag: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F8EEE8',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  skillText: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  detailCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 12,
    padding: 15,
  },
  sectionTitle: {
    color: AuthColors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  description: {
    color: AuthColors.text,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },
  secondaryText: {
    color: AuthColors.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
  },
  metadataLine: {
    borderTopColor: AuthColors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 9,
  },
  metadataLabel: {
    color: AuthColors.secondary,
    fontSize: 10,
  },
  metadataValue: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  attachmentRow: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    marginTop: 11,
    padding: 9,
  },
  attachmentIcon: {
    alignItems: 'center',
    backgroundColor: '#F8EEE8',
    borderRadius: 8,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  attachmentCopy: {
    flex: 1,
  },
  attachmentName: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  linkRow: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 9,
    padding: 10,
  },
  linkText: {
    color: AuthColors.primary,
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
  },
  noticeCard: {
    alignItems: 'center',
    backgroundColor: '#F8EEE8',
    borderRadius: 11,
    flexDirection: 'row',
    gap: 9,
    marginBottom: 12,
    padding: 12,
  },
  noticeText: {
    color: AuthColors.text,
    flex: 1,
    fontSize: 10,
    lineHeight: 15,
  },
  noticeCardInline: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  label: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 14,
  },
  input: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    color: AuthColors.text,
    fontSize: 11,
    marginTop: 6,
    minHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  multiline: {
    minHeight: 85,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 45,
  },
  primaryButtonText: {
    color: AuthColors.card,
    fontSize: 11,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.65,
  },
  errorText: {
    color: AuthColors.primary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
  },
  acknowledgedBanner: {
    alignItems: 'center',
    backgroundColor: '#EFF6F0',
    borderRadius: 9,
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
    padding: 10,
  },
  acknowledgedText: {
    color: '#356C46',
    flex: 1,
    fontSize: 10,
    fontWeight: '700',
  },
  inlineState: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
  },
  inlineError: {
    marginTop: 10,
  },
  retryButton: {
    alignSelf: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 11,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  retryText: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  ackHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  countText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  acknowledgementRow: {
    alignItems: 'center',
    borderTopColor: AuthColors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 9,
    marginTop: 11,
    paddingTop: 10,
  },
  ackAvatar: {
    alignItems: 'center',
    backgroundColor: '#F1E8DF',
    borderRadius: 17,
    height: 34,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 34,
  },
  ackAvatarImage: {
    height: '100%',
    width: '100%',
  },
  ackInitials: {
    color: AuthColors.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  ackCopy: {
    flex: 1,
  },
  ackName: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  ackReason: {
    color: AuthColors.text,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 15,
    padding: 22,
  },
  stateTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 11,
    textAlign: 'center',
  },
  stateText: {
    color: AuthColors.secondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
    textAlign: 'center',
  },
});
