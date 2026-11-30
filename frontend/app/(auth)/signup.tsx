import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthHeader } from '@/components/auth/AuthHeader';
import { WelcomeSection } from '@/components/auth/WelcomeSection';
import { AuthColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/services/api';
import { createUser } from '@/services/users';

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type SelectedImage = {
  uri: string;
  name: string;
  type: string;
  file?: Blob;
};

function getCreateError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return 'That email or phone number is already registered. Try signing in instead.';
    }
    return error.message;
  }

  if (error instanceof TypeError) {
    return 'Unable to connect to the server. Check your connection and try again.';
  }

  return 'We could not create your profile. Please try again.';
}

export default function Signup() {
  const { signIn } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [image, setImage] = useState<SelectedImage | undefined>();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isPickingImage, setIsPickingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileCreated, setProfileCreated] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const submitLock = useRef(false);

  const chooseImage = async () => {
    setFormError(null);
    setIsPickingImage(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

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

      const extension = type.split('/')[1];
      setImage({
        uri: asset.uri,
        name: asset.fileName || `profile-picture.${extension}`,
        type,
        ...(asset.file ? { file: asset.file } : {}),
      });
    } catch {
      setFormError('Unable to open your photo library. Please try again.');
    } finally {
      setIsPickingImage(false);
    }
  };

  const handleCreateProfile = async () => {
    if (submitLock.current || profileCreated) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setFormError('Enter your full name to continue.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setFormError('Your password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Your passwords do not match.');
      return;
    }

    setFormError(null);
    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await createUser({
        name: trimmedName,
        email: trimmedEmail,
        password,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        ...(image ? { image } : {}),
      });
      setProfileCreated(true);

      try {
        await signIn(trimmedEmail, password);
        router.replace('/(tabs)/home');
      } catch {
        setFormError(
          'Your profile was created, but we could not sign you in. Please sign in with your new credentials.',
        );
      }
    } catch (error) {
      setFormError(getCreateError(error));
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <AuthHeader />
            <WelcomeSection
              badge="Your professional identity starts here."
              description="Create your account and start building a profile that grows with your skills."
              title="Create your profile"
            />

            <View style={styles.formCard}>
              <View style={styles.avatarSection}>
                <View style={styles.avatar}>
                  {image ? (
                    <Image source={{ uri: image.uri }} style={styles.avatarImage} />
                  ) : (
                    <Ionicons
                      color={AuthColors.secondary}
                      name="person-outline"
                      size={28}
                    />
                  )}
                </View>
                <View style={styles.avatarCopy}>
                  <Text style={styles.avatarTitle}>Profile picture</Text>
                  <Text style={styles.helperText}>
                    Optional · JPEG, PNG, WebP · up to 2 MB
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isPickingImage || isSubmitting}
                    onPress={() => void chooseImage()}
                  >
                    {isPickingImage ? (
                      <ActivityIndicator
                        color={AuthColors.primary}
                        size="small"
                        style={styles.pickerSpinner}
                      />
                    ) : (
                      <Text style={styles.uploadAction}>
                        {image ? 'Choose a different photo' : 'Choose a photo'}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>

              <Text style={styles.label}>Full name</Text>
              <TextInput
                autoCapitalize="words"
                autoComplete="name"
                autoCorrect={false}
                maxLength={100}
                placeholder="e.g. Alex Morgan"
                placeholderTextColor={AuthColors.muted}
                returnKeyType="next"
                selectionColor={AuthColors.primary}
                style={styles.input}
                textContentType="name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setFormError(null);
                }}
              />

              <Text style={styles.label}>Email</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                maxLength={254}
                placeholder="name@example.com"
                placeholderTextColor={AuthColors.muted}
                returnKeyType="next"
                selectionColor={AuthColors.primary}
                style={styles.input}
                textContentType="emailAddress"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setFormError(null);
                }}
              />

              <Text style={styles.label}>
                Phone number <Text style={styles.optional}>(optional)</Text>
              </Text>
              <TextInput
                autoComplete="tel"
                keyboardType="phone-pad"
                maxLength={30}
                placeholder="Add a phone number"
                placeholderTextColor={AuthColors.muted}
                returnKeyType="next"
                selectionColor={AuthColors.primary}
                style={styles.input}
                textContentType="telephoneNumber"
                value={phone}
                onChangeText={(value) => {
                  setPhone(value);
                  setFormError(null);
                }}
              />

              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordInput}>
                <TextInput
                  autoCapitalize="none"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  placeholderTextColor={AuthColors.muted}
                  returnKeyType="next"
                  secureTextEntry={!passwordVisible}
                  selectionColor={AuthColors.primary}
                  style={styles.passwordTextInput}
                  textContentType="newPassword"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setFormError(null);
                  }}
                />
                <Pressable
                  accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setPasswordVisible((visible) => !visible)}
                >
                  <Ionicons
                    color={AuthColors.secondary}
                    name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                  />
                </Pressable>
              </View>
              <Text style={styles.helperText}>Use at least 8 characters.</Text>

              <Text style={styles.label}>Confirm password</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="new-password"
                placeholder="Enter your password again"
                placeholderTextColor={AuthColors.muted}
                returnKeyType="done"
                secureTextEntry={!passwordVisible}
                selectionColor={AuthColors.primary}
                style={styles.input}
                textContentType="newPassword"
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  setFormError(null);
                }}
                onSubmitEditing={() => void handleCreateProfile()}
              />

              {formError && (
                <View accessibilityRole="alert" style={styles.errorBanner}>
                  <Ionicons
                    color={AuthColors.primary}
                    name="alert-circle-outline"
                    size={17}
                  />
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              )}

              {profileCreated && (
                <Pressable
                  accessibilityRole="button"
                  style={styles.signInLink}
                  onPress={() => router.replace('/(auth)/login')}
                >
                  <Text style={styles.signInLinkText}>Go to sign in</Text>
                </Pressable>
              )}

              {!profileCreated && (
                <Pressable
                  accessibilityRole="button"
                  disabled={isSubmitting || isPickingImage}
                  style={({ pressed }) => [
                    styles.submitButton,
                    (pressed || isSubmitting || isPickingImage) && styles.pressed,
                  ]}
                  onPress={() => void handleCreateProfile()}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={AuthColors.card} size="small" />
                  ) : (
                    <Text style={styles.submitText}>Create profile</Text>
                  )}
                </Pressable>
              )}

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account?</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace('/(auth)/login')}
                >
                  <Text style={styles.footerLink}>Sign in</Text>
                </Pressable>
              </View>
            </View>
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
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: 16,
    paddingBottom: 24,
  },
  content: {
    alignSelf: 'center',
    maxWidth: 520,
    width: '100%',
  },
  formCard: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  avatarSection: {
    alignItems: 'center',
    borderBottomColor: AuthColors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 14,
    paddingBottom: 16,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 36,
    height: 72,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 72,
  },
  avatarImage: {
    height: '100%',
    width: '100%',
  },
  avatarCopy: {
    flex: 1,
  },
  avatarTitle: {
    color: AuthColors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  label: {
    color: AuthColors.text,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 5,
    marginTop: 14,
  },
  optional: {
    color: AuthColors.secondary,
    fontSize: 10,
    fontWeight: '400',
  },
  input: {
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    color: AuthColors.text,
    fontSize: 13,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  passwordInput: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  passwordTextInput: {
    color: AuthColors.text,
    flex: 1,
    fontSize: 13,
    minHeight: 42,
    paddingVertical: 8,
  },
  helperText: {
    color: AuthColors.secondary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  uploadAction: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 7,
  },
  pickerSpinner: {
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  errorBanner: {
    alignItems: 'flex-start',
    backgroundColor: '#FFF5F1',
    borderRadius: 9,
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    padding: 11,
  },
  errorText: {
    color: AuthColors.primary,
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 46,
  },
  submitText: {
    color: AuthColors.card,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  signInLink: {
    alignSelf: 'center',
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 40,
  },
  signInLinkText: {
    color: AuthColors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    marginTop: 18,
  },
  footerText: {
    color: AuthColors.secondary,
    fontSize: 11,
  },
  footerLink: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
});
