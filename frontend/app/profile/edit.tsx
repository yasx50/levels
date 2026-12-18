import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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

import { ProfileAvatar } from '@/components/profile/ProfileSections';
import { AuthColors } from '@/constants/theme';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { useAppBack } from '@/hooks/useAppBack';
import { ProfileUpdateError } from '@/services/profile';
import type { UserImageInput } from '@/services/users';
import type {
  ProfileVisibilityEnum,
  UserAccountType,
  UserProfile,
} from '@/types/profile';

const BIO_MAX_LENGTH = 300;
const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVAILABILITY_OPTIONS = [
  'Open to opportunities',
  'Available for collaboration',
  'Open to internships',
  'Open to freelance projects',
  'Not available',
];
const ACCOUNT_TYPES: { value: UserAccountType; label: string }[] = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'CREATOR', label: 'Creator' },
  { value: 'RESEARCHER', label: 'Researcher' },
  { value: 'RECRUITER', label: 'Recruiter' },
];
const VISIBILITY_OPTIONS: {
  value: ProfileVisibilityEnum;
  title: string;
  description: string;
}[] = [
  {
    value: 'PUBLIC',
    title: 'Public',
    description: 'Anyone can discover and view your public profile.',
  },
  {
    value: 'CONNECTIONS_ONLY',
    title: 'Connections Only',
    description: 'Only your accepted connections can access restricted profile information.',
  },
  {
    value: 'PRIVATE',
    title: 'Private',
    description: 'Restrict access to your profile.',
  },
];

type EditForm = {
  name: string;
  bio: string;
  userType: UserAccountType;
  role: string;
  field: string;
  location: string;
  locationVisible: boolean;
  availability: string;
  profileVisibility: ProfileVisibilityEnum;
};

function profileToForm(profile: UserProfile): EditForm {
  return {
    name: profile.name ?? '',
    bio: profile.bio ?? '',
    userType: profile.userType ?? 'STUDENT',
    role: profile.role ?? '',
    field: profile.field ?? '',
    location: profile.location ?? '',
    locationVisible: profile.locationVisible ?? true,
    availability: profile.availability ?? '',
    profileVisibility: profile.profileVisibility ?? 'PUBLIC',
  };
}

export default function EditProfile() {
  const goBack = useAppBack('/(tabs)/profile');
  const { data, isPending, error } = useProfile();
  const updateProfile = useUpdateProfile();
  const initialProfile = data ?? null;
  const [form, setForm] = useState<EditForm>(() =>
    initialProfile ? profileToForm(initialProfile) : profileToForm({
      id: '',
      name: '',
      avatarUrl: null,
      designation: '',
      specialization: '',
      location: '',
      experienceLevel: '',
      bio: '',
      interests: '',
      role: '',
      field: '',
      locationVisible: true,
      availability: '',
      userType: 'STUDENT',
      profileVisibility: 'PUBLIC',
    }),
  );
  const [pendingImage, setPendingImage] = useState<UserImageInput | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [isPickingImage, setIsPickingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const disableRemovalPreventionRef = useRef<() => void>(() => {});

  const initialForm = useMemo(
    () => (initialProfile ? profileToForm(initialProfile) : null),
    [initialProfile],
  );

  const hasUnsavedChanges = Boolean(
    initialForm &&
      (JSON.stringify(form) !== JSON.stringify(initialForm) ||
        pendingImage !== null ||
        removePhoto),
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

  const setField = <K extends keyof EditForm>(key: K, value: EditForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError(null);
  };

  const initials = form.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
  const previewAvatar = removePhoto ? null : pendingImage?.uri ?? initialProfile?.avatarUrl ?? null;
  const availabilityPreset = AVAILABILITY_OPTIONS.includes(form.availability)
    ? form.availability
    : form.availability
      ? 'Custom'
      : '';

  const chooseImage = async () => {
    setFormError(null);
    setIsPickingImage(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        setFormError('Photo library access is required to change your profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const type = asset.mimeType?.toLowerCase();
      if (!type || !ALLOWED_AVATAR_TYPES.includes(type)) {
        setFormError('Choose a JPEG, PNG, or WebP profile picture.');
        return;
      }
      if (asset.fileSize !== undefined && asset.fileSize > MAX_AVATAR_SIZE) {
        setFormError('Your profile picture must be 2 MB or smaller.');
        return;
      }
      setPendingImage({
        uri: asset.uri,
        name: asset.fileName || `profile-picture.${type.split('/')[1]}`,
        type,
        ...(asset.file ? { file: asset.file } : {}),
      });
      setRemovePhoto(false);
    } catch {
      setFormError('Unable to open your photo library. Please try again.');
    } finally {
      setIsPickingImage(false);
    }
  };

  const save = async () => {
    if (submitLock.current || updateProfile.isPending || !initialProfile) return;
    if (!form.name.trim()) {
      setFormError('Enter your full name.');
      return;
    }
    if (Array.from(form.bio).length > BIO_MAX_LENGTH) {
      setFormError(`Bio must be ${BIO_MAX_LENGTH} characters or fewer.`);
      return;
    }
    if (!ACCOUNT_TYPES.some((item) => item.value === form.userType)) {
      setFormError('Choose a valid account type.');
      return;
    }
    if (!VISIBILITY_OPTIONS.some((item) => item.value === form.profileVisibility)) {
      setFormError('Choose a valid profile visibility.');
      return;
    }

    const input: import('@/types/profile').UpdateProfileFormData = {};
    if (form.name.trim() !== initialProfile.name.trim()) input.name = form.name.trim();
    if (form.bio.trim() !== (initialProfile.bio ?? '').trim()) {
      input.bio = form.bio.trim() ? form.bio.trim() : null;
    }
    if (form.role.trim() !== (initialProfile.role ?? '').trim()) {
      input.role = form.role.trim() ? form.role.trim() : null;
    }
    if (form.field.trim() !== (initialProfile.field ?? '').trim()) {
      input.field = form.field.trim() ? form.field.trim() : null;
    }
    if (form.location.trim() !== (initialProfile.location ?? '').trim()) {
      input.location = form.location.trim() ? form.location.trim() : null;
    }
    if (form.locationVisible !== initialProfile.locationVisible) {
      input.locationVisible = form.locationVisible;
    }
    if (form.availability.trim() !== (initialProfile.availability ?? '').trim()) {
      input.availability = form.availability.trim() ? form.availability.trim() : null;
    }
    if (form.userType !== initialProfile.userType) input.userType = form.userType;
    if (form.profileVisibility !== initialProfile.profileVisibility) {
      input.profileVisibility = form.profileVisibility;
    }
    if (pendingImage) input.image = pendingImage;
    if (removePhoto) input.avatarUrl = null;

    if (Object.keys(input).length === 0) {
      Alert.alert('No changes', 'Your profile is already up to date.');
      return;
    }

    submitLock.current = true;
    setFormError(null);
    try {
      await updateProfile.mutateAsync(input);
      setPendingImage(null);
      setRemovePhoto(false);
      disableRemovalPrevention();
      Alert.alert('Profile updated', 'Your profile changes have been saved.');
      goBack();
    } catch (saveError) {
      setFormError(
        saveError instanceof ProfileUpdateError
          ? saveError.message
          : saveError instanceof Error
            ? saveError.message
            : 'We could not save your profile. Please try again.',
      );
    } finally {
      submitLock.current = false;
    }
  };

  if (isPending) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingState}>
          <ActivityIndicator color={AuthColors.primary} />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !initialProfile) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingState}>
          <Ionicons color={AuthColors.primary} name="cloud-offline-outline" size={24} />
          <Text style={styles.loadingText}>
            {error ? "We couldn't load your profile." : "We couldn't find your profile."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to Profile"
          accessibilityRole="button"
          hitSlop={8}
          style={styles.backButton}
          onPress={goBack}
        >
          <Ionicons color={AuthColors.text} name="chevron-back" size={21} />
          <Text style={styles.backLabel}>Profile</Text>
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          {hasUnsavedChanges ? <Text style={styles.unsaved}>Unsaved changes</Text> : null}
        </View>
        <View style={styles.headerAvatar}>
          <ProfileAvatar
            avatarUrl={previewAvatar}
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
        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.photoCard}>
            <ProfileAvatar
              avatarUrl={previewAvatar}
              initials={initials || 'S'}
              name={form.name || 'Your profile'}
              size={82}
            />
            <View style={styles.photoActions}>
              <Text style={styles.sectionTitle}>Profile Photo</Text>
              <Pressable
                accessibilityRole="button"
                disabled={isPickingImage}
                style={styles.secondaryButton}
                onPress={() => void chooseImage()}
              >
                {isPickingImage ? (
                  <ActivityIndicator color={AuthColors.primary} size="small" />
                ) : (
                  <>
                    <Ionicons color={AuthColors.primary} name="camera-outline" size={16} />
                    <Text style={styles.secondaryButtonText}>Change Photo</Text>
                  </>
                )}
              </Pressable>
              {(initialProfile.avatarUrl || pendingImage) && !removePhoto ? (
                <Pressable
                  accessibilityRole="button"
                  style={styles.removeButton}
                  onPress={() => {
                    setPendingImage(null);
                    setRemovePhoto(true);
                  }}
                >
                  <Text style={styles.removeButtonText}>Remove Photo</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <ProfileField
              label="Full Name"
              placeholder="Enter your full name"
              value={form.name}
              onChangeText={(value) => setField('name', value)}
            />
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Bio</Text>
              <TextInput
                accessibilityLabel="Bio"
                autoCapitalize="sentences"
                multiline
                placeholder="Tell people about yourself, your expertise, and what you are building..."
                placeholderTextColor={AuthColors.muted}
                style={[styles.input, styles.bioInput]}
                textAlignVertical="top"
                value={form.bio}
                onChangeText={(value) =>
                  setField(
                    'bio',
                    Array.from(value).slice(0, BIO_MAX_LENGTH).join(''),
                  )
                }
              />
              <Text style={styles.bioCounter}>
                {Array.from(form.bio).length}/{BIO_MAX_LENGTH}
              </Text>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Account Type</Text>
              <View style={styles.accountGrid}>
                {ACCOUNT_TYPES.map((item) => {
                  const selected = form.userType === item.value;
                  return (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      key={item.value}
                      style={[styles.accountOption, selected && styles.selectedOption]}
                      onPress={() => setField('userType', item.value)}
                    >
                      <Text style={[styles.accountText, selected && styles.selectedText]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Professional Identity</Text>
            <ProfileField
              label="Professional Role"
              placeholder="Full Stack Developer"
              value={form.role}
              onChangeText={(value) => setField('role', value)}
            />
            <ProfileField
              label="Field / Industry"
              placeholder="Software Engineering"
              value={form.field}
              onChangeText={(value) => setField('field', value)}
            />
            <ProfileField
              label="Location"
              placeholder="Mumbai, Maharashtra, India"
              value={form.location}
              onChangeText={(value) => setField('location', value)}
            />
            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleLabel}>Show my location on profile</Text>
                <Text style={styles.toggleDescription}>
                  Control whether other people can see your location.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Show my location on profile"
                onValueChange={(value) => setField('locationVisible', value)}
                thumbColor={AuthColors.card}
                trackColor={{ false: '#D5D2C8', true: AuthColors.primary }}
                value={form.locationVisible}
              />
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Professional Availability</Text>
            <View style={styles.availabilityList}>
              {AVAILABILITY_OPTIONS.map((option) => {
                const selected = availabilityPreset === option;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    key={option}
                    style={[styles.availabilityOption, selected && styles.selectedOption]}
                    onPress={() => setField('availability', option)}
                  >
                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                    <Text style={[styles.optionText, selected && styles.selectedText]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: availabilityPreset === 'Custom' }}
                style={[
                  styles.availabilityOption,
                  availabilityPreset === 'Custom' && styles.selectedOption,
                ]}
                onPress={() => setField('availability', '')}
              >
                <View
                  style={[
                    styles.radio,
                    availabilityPreset === 'Custom' && styles.radioSelected,
                  ]}
                >
                  {availabilityPreset === 'Custom' ? (
                    <View style={styles.radioInner} />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.optionText,
                    availabilityPreset === 'Custom' && styles.selectedText,
                  ]}
                >
                  Custom
                </Text>
              </Pressable>
            </View>
            {availabilityPreset === 'Custom' ? (
              <ProfileField
                label="Custom availability"
                placeholder="Describe your availability"
                value={form.availability}
                onChangeText={(value) => setField('availability', value)}
              />
            ) : null}
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Profile Visibility</Text>
            {VISIBILITY_OPTIONS.map((option) => {
              const selected = form.profileVisibility === option.value;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  key={option.value}
                  style={[styles.visibilityOption, selected && styles.selectedVisibility]}
                  onPress={() => setField('profileVisibility', option.value)}
                >
                  <View style={styles.visibilityCopy}>
                    <Text style={[styles.visibilityTitle, selected && styles.selectedText]}>
                      {option.title}
                    </Text>
                    <Text style={styles.visibilityDescription}>{option.description}</Text>
                  </View>
                  <View style={[styles.radio, selected && styles.radioSelected]}>
                    {selected ? <View style={styles.radioInner} /> : null}
                  </View>
                </Pressable>
              );
            })}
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
            disabled={!hasUnsavedChanges || updateProfile.isPending}
            style={[
              styles.saveButton,
              (!hasUnsavedChanges || updateProfile.isPending) && styles.disabled,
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ProfileField({
  label,
  placeholder,
  value,
  onChangeText,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={AuthColors.muted}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: AuthColors.background, flex: 1 },
  keyboard: { flex: 1 },
  header: {
    alignItems: 'center',
    borderBottomColor: AuthColors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    height: 58,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  backButton: { alignItems: 'center', flexDirection: 'row', left: 14, position: 'absolute' },
  backLabel: { color: AuthColors.text, fontSize: 12, fontWeight: '600' },
  headerTitleWrap: { alignItems: 'center' },
  headerTitle: { color: AuthColors.text, fontSize: 15, fontWeight: '800' },
  unsaved: { color: AuthColors.primary, fontSize: 9, marginTop: 2 },
  headerAvatar: { alignItems: 'center', justifyContent: 'center', position: 'absolute', right: 14 },
  form: { alignSelf: 'center', maxWidth: 560, paddingBottom: 18, paddingHorizontal: 20, width: '100%' },
  loadingState: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  loadingText: { color: AuthColors.secondary, fontSize: 12, marginTop: 8 },
  photoCard: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 16,
    padding: 16,
  },
  photoActions: { flex: 1, marginLeft: 14 },
  sectionCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 15,
    paddingVertical: 16,
  },
  sectionTitle: { color: AuthColors.text, fontSize: 14, fontWeight: '800' },
  secondaryButton: {
    alignItems: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    minHeight: 40,
  },
  secondaryButtonText: { color: AuthColors.primary, fontSize: 11, fontWeight: '700', marginLeft: 6 },
  removeButton: { alignItems: 'center', marginTop: 9, minHeight: 28, justifyContent: 'center' },
  removeButtonText: { color: '#A33B2B', fontSize: 11, fontWeight: '700' },
  fieldGroup: { marginTop: 15 },
  fieldLabel: { color: AuthColors.text, fontSize: 12, fontWeight: '700', marginBottom: 7 },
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
  bioInput: { height: 112, textAlignVertical: 'top' },
  bioCounter: { alignSelf: 'flex-end', color: AuthColors.secondary, fontSize: 10, marginTop: 5 },
  accountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  accountOption: {
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  accountText: { color: AuthColors.secondary, fontSize: 11, fontWeight: '700' },
  selectedOption: { backgroundColor: '#F8EEE8', borderColor: AuthColors.primary },
  selectedText: { color: AuthColors.primary },
  toggleRow: {
    alignItems: 'center',
    borderTopColor: AuthColors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
  },
  toggleCopy: { flex: 1, paddingRight: 12 },
  toggleLabel: { color: AuthColors.text, fontSize: 12, fontWeight: '700' },
  toggleDescription: { color: AuthColors.secondary, fontSize: 10, lineHeight: 15, marginTop: 3 },
  availabilityList: { marginTop: 7 },
  availabilityOption: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 7,
    minHeight: 42,
    paddingHorizontal: 11,
  },
  radio: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 16,
    justifyContent: 'center',
    marginRight: 9,
    width: 16,
  },
  radioSelected: { borderColor: AuthColors.primary },
  radioInner: { backgroundColor: AuthColors.primary, borderRadius: 4, height: 8, width: 8 },
  optionText: { color: AuthColors.secondary, fontSize: 11, fontWeight: '600' },
  visibilityOption: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 8,
    minHeight: 66,
    paddingHorizontal: 12,
  },
  selectedVisibility: { backgroundColor: '#FDF8F4', borderColor: AuthColors.primary },
  visibilityCopy: { flex: 1, paddingRight: 12 },
  visibilityTitle: { color: AuthColors.text, fontSize: 12, fontWeight: '800' },
  visibilityDescription: { color: AuthColors.secondary, fontSize: 10, lineHeight: 15, marginTop: 3 },
  errorBanner: {
    alignItems: 'center',
    backgroundColor: '#FAEEEA',
    borderRadius: 9,
    flexDirection: 'row',
    gap: 7,
    marginTop: 12,
    padding: 11,
  },
  errorText: { color: '#8E3226', flex: 1, fontSize: 11, lineHeight: 16 },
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
  saveText: { color: AuthColors.card, fontSize: 12, fontWeight: '800' },
  disabled: { opacity: 0.55 },
});
