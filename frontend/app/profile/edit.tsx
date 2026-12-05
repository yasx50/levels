import { Ionicons } from '@expo/vector-icons';
import { router, usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileAvatar } from '@/components/profile/ProfileSections';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import type {
  ProfileChecklist,
  UpdateProfileFormData,
  UserProfile,
} from '@/types/profile';

const BIO_MAX_LENGTH = 300;

function countBioCharacters(value: string) {
  return Array.from(value).length;
}

export default function EditProfile() {
  const { data, isPending, error } = useProfile();
  const { user } = useAuth();
  const profile = data ?? null;

  return (
    <EditProfileForm
      key={profile?.id ?? user?.id ?? 'loading'}
      error={error}
      isPending={isPending}
      profile={profile}
      userId={user?.id ?? ''}
    />
  );
}

function EditProfileForm({
  profile,
  isPending,
  error,
  userId,
}: {
  profile: UserProfile | null;
  isPending: boolean;
  error: unknown;
  userId: string;
}) {
  const updateProfile = useUpdateProfile();
  const submitLock = useRef(false);
  const [form, setForm] = useState<UpdateProfileFormData>(() =>
    profile
      ? {
          name: profile.name,
          email: profile.email ?? '',
          phone: profile.phone ?? '',
          bio: profile.bio ?? '',
        }
      : {
          name: '',
          email: '',
          phone: '',
          bio: '',
        },
  );
  const [formError, setFormError] = useState<string | null>(null);
  const disableRemovalPreventionRef = useRef<() => void>(() => {});

  const hasUnsavedChanges = Boolean(
    profile &&
      (form.name.trim() !== profile.name.trim() ||
        form.email.trim() !== (profile.email ?? '').trim() ||
        form.phone.trim() !== (profile.phone ?? '').trim() ||
        form.bio.trim() !== (profile.bio ?? '').trim()),
  );

  const disableRemovalPrevention = usePreventRemove(
    hasUnsavedChanges,
    ({ repeat }) => {
      Alert.alert(
        'Discard unsaved changes?',
        'Your profile edits have not been saved.',
        [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              disableRemovalPreventionRef.current();
              repeat();
            },
          },
        ],
      );
    },
  );
  useEffect(() => {
    disableRemovalPreventionRef.current = disableRemovalPrevention;
  }, [disableRemovalPrevention]);

  const checklist = useMemo<ProfileChecklist>(() => {
    const items = [
      { label: 'Add your full name.', completed: form.name.trim().length > 0 },
      { label: 'Add an email address.', completed: form.email.trim().length > 0 },
      { label: 'Add a phone number.', completed: form.phone.trim().length > 0 },
    ];
    const completedCount = items.filter((item) => item.completed).length;
    return {
      items,
      completedCount,
      totalCount: items.length,
      completionPercentage: Math.round((completedCount / items.length) * 100),
    };
  }, [form]);

  const initials = form.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();

  const setField = (field: keyof UpdateProfileFormData, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(null);
  };

  const setBio = (value: string) => {
    const characters = Array.from(value);
    setField(
      'bio',
      characters.length > BIO_MAX_LENGTH
        ? characters.slice(0, BIO_MAX_LENGTH).join('')
        : value,
    );
  };

  const save = async () => {
    if (submitLock.current || updateProfile.isPending) {
      return;
    }
    if (countBioCharacters(form.bio) > BIO_MAX_LENGTH) {
      setFormError(`Bio must be ${BIO_MAX_LENGTH} characters or fewer.`);
      return;
    }
    if (!form.name.trim()) {
      setFormError('Enter your full name to continue.');
      return;
    }
    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (profile?.email && !form.email.trim()) {
      setFormError('Keep your email address filled in; it cannot be removed here.');
      return;
    }
    if (profile?.phone && !form.phone.trim()) {
      setFormError('Keep your phone number filled in; it cannot be removed here.');
      return;
    }
    const bio = form.bio.trim();
    if (bio !== (profile?.bio ?? '').trim()) {
      setFormError(
        'Bio changes cannot be saved yet because the current profile API does not accept a bio. Your edits are still on this screen.',
      );
      return;
    }
    if (!userId) {
      setFormError('Your account could not be identified. Please sign in again.');
      return;
    }

    const hasProfileChanges =
      form.name.trim() !== (profile?.name ?? '').trim() ||
      form.email.trim() !== (profile?.email ?? '').trim() ||
      form.phone.trim() !== (profile?.phone ?? '').trim();
    if (!hasProfileChanges) {
      Alert.alert('No changes', 'Your profile is already up to date.');
      router.back();
      return;
    }

    setFormError(null);
    submitLock.current = true;
    try {
      await updateProfile.mutateAsync({
        userId,
        input: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          bio,
        },
      });
      setForm((current) => ({
        ...current,
        name: current.name.trim(),
        email: current.email.trim(),
        phone: current.phone.trim(),
        bio,
      }));
      Alert.alert('Profile updated', 'Your profile changes have been saved.');
      disableRemovalPrevention();
      router.back();
    } catch (saveError) {
      setFormError(
        saveError instanceof Error
          ? saveError.message
          : 'We could not save your profile. Please try again.',
      );
    } finally {
      submitLock.current = false;
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to Profile"
          accessibilityRole="button"
          hitSlop={8}
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons color={AuthColors.text} name="chevron-back" size={21} />
          <Text style={styles.backLabel}>Profile</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Edit profile</Text>
        <View style={styles.headerAvatar}>
          <ProfileAvatar
            avatarUrl={profile?.avatarUrl ?? null}
            initials={initials || 'S'}
            name={form.name || 'Your profile'}
            size={36}
          />
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboard}
      >
        {isPending ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={AuthColors.primary} />
            <Text style={styles.loadingText}>Loading your profile...</Text>
          </View>
        ) : error || !profile ? (
          <View style={styles.loadingState}>
            <Ionicons color={AuthColors.primary} name="cloud-offline-outline" size={24} />
            <Text style={styles.loadingText}>
              {error
                ? "We couldn't load your profile."
                : "We couldn't find your user profile."}
            </Text>
          </View>
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.introduction}>
                <Text style={styles.heading}>Make your identity easier to trust.</Text>
                <Text style={styles.subtitle}>
                  Keep your account details current.
                </Text>
              </View>

              <ProfileField
                label="Full name"
                placeholder="Enter your full name"
                value={form.name}
                onChangeText={(value) => setField('name', value)}
              />
              <ProfileField
                autoCapitalize="none"
                keyboardType="email-address"
                label="Email"
                placeholder="Enter your email address"
                value={form.email}
                onChangeText={(value) => setField('email', value)}
              />
              <ProfileField
                autoCapitalize="none"
                keyboardType="phone-pad"
                label="Phone"
                placeholder="Enter your phone number"
                value={form.phone}
                onChangeText={(value) => setField('phone', value)}
              />
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Bio</Text>
                <TextInput
                  accessibilityLabel="Bio"
                  accessibilityHint={`Up to ${BIO_MAX_LENGTH} characters`}
                  autoCapitalize="sentences"
                  multiline
                  placeholder="Tell people about yourself, your expertise, and what you are building..."
                  placeholderTextColor={AuthColors.muted}
                  scrollEnabled
                  style={[styles.input, styles.bioInput]}
                  textAlignVertical="top"
                  value={form.bio}
                  onChangeText={setBio}
                />
                <Text
                  accessibilityLabel={`${countBioCharacters(form.bio)} of ${BIO_MAX_LENGTH} characters`}
                  style={[
                    styles.bioCounter,
                    countBioCharacters(form.bio) > BIO_MAX_LENGTH &&
                      styles.bioCounterError,
                  ]}
                >
                  {countBioCharacters(form.bio)}/{BIO_MAX_LENGTH}
                </Text>
              </View>

              <View style={styles.checklistCard}>
                <View style={styles.checklistHeader}>
                  <Text style={styles.checklistTitle}>Profile checklist</Text>
                  <Text style={styles.checklistPercentage}>
                    {checklist.completedCount}/{checklist.totalCount} ·{' '}
                    {checklist.completionPercentage}%
                  </Text>
                </View>
                {checklist.items.map((item) => (
                  <View key={item.label} style={styles.checklistItem}>
                    <View
                      style={[
                        styles.checklistIndicator,
                        item.completed && styles.checklistIndicatorCompleted,
                      ]}
                    >
                      {item.completed ? (
                        <Ionicons color={AuthColors.card} name="checkmark" size={12} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.checklistLabel,
                        item.completed && styles.checklistLabelCompleted,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>

              {formError ? (
                <View accessibilityRole="alert" style={styles.errorBanner}>
                  <Ionicons color="#A33B2B" name="alert-circle-outline" size={17} />
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                disabled={updateProfile.isPending}
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && !updateProfile.isPending && styles.pressed,
                  updateProfile.isPending && styles.disabled,
                ]}
                onPress={() => void save()}
              >
                {updateProfile.isPending ? (
                  <ActivityIndicator color={AuthColors.card} />
                ) : (
                  <Text style={styles.saveText}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type ProfileFieldProps = {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  keyboardType?: TextInputProps['keyboardType'];
};

function ProfileField({
  label,
  placeholder,
  value,
  onChangeText,
  autoCapitalize = 'words',
  keyboardType = 'default',
}: ProfileFieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={AuthColors.muted}
        returnKeyType="next"
        style={styles.input}
        textAlignVertical="center"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: AuthColors.background,
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    borderBottomColor: AuthColors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    height: 58,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  backButton: {
    alignItems: 'center',
    flexDirection: 'row',
    left: 14,
    position: 'absolute',
  },
  backLabel: {
    color: AuthColors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  headerTitle: {
    color: AuthColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  headerAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    right: 14,
  },
  form: {
    alignSelf: 'center',
    maxWidth: 560,
    paddingBottom: 18,
    paddingHorizontal: 20,
    width: '100%',
  },
  introduction: {
    paddingBottom: 4,
    paddingTop: 20,
  },
  heading: {
    color: AuthColors.text,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
  fieldGroup: {
    marginTop: 17,
  },
  fieldLabel: {
    color: AuthColors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 11,
    borderWidth: 1,
    color: AuthColors.text,
    fontSize: 13,
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  bioInput: {
    height: 136,
    textAlignVertical: 'top',
  },
  bioCounter: {
    alignSelf: 'flex-end',
    color: AuthColors.secondary,
    fontSize: 10,
    marginTop: 5,
  },
  bioCounterError: {
    color: '#A33B2B',
  },
  checklistCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 18,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  checklistHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  checklistTitle: {
    color: AuthColors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  checklistPercentage: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  checklistItem: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 34,
  },
  checklistIndicator: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    height: 20,
    justifyContent: 'center',
    marginRight: 9,
    width: 20,
  },
  checklistIndicatorCompleted: {
    backgroundColor: AuthColors.primary,
    borderColor: AuthColors.primary,
  },
  checklistLabel: {
    color: AuthColors.secondary,
    fontSize: 11,
  },
  checklistLabelCompleted: {
    color: AuthColors.text,
  },
  errorBanner: {
    alignItems: 'center',
    backgroundColor: '#FAEEEA',
    borderRadius: 9,
    flexDirection: 'row',
    gap: 7,
    marginTop: 14,
    padding: 11,
  },
  errorText: {
    color: '#8E3226',
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  footer: {
    alignSelf: 'center',
    backgroundColor: AuthColors.background,
    borderTopColor: AuthColors.border,
    borderTopWidth: 1,
    maxWidth: 560,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 10 : 12,
    width: '100%',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 11,
    justifyContent: 'center',
    minHeight: 48,
  },
  saveText: {
    color: AuthColors.card,
    fontSize: 12,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.82,
  },
  loadingState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  loadingText: {
    color: AuthColors.secondary,
    fontSize: 12,
    marginTop: 8,
  },
});
