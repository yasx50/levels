import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { AuthColors } from '@/constants/theme';
import { getErrorMessage, useAuth } from '@/context/AuthContext';

// Turn on once the backend has its Google credentials.
const isGoogleEnabled = process.env.EXPO_PUBLIC_GOOGLE_SIGN_IN === 'true';

export function SocialLoginButton({
  onError,
}: {
  onError: (message: string | null) => void;
}) {
  const { signInWithGoogle } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isGoogleEnabled) return null;

  const handlePress = async () => {
    onError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      onError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isSubmitting}
      style={({ pressed }) => [
        styles.button,
        (pressed || isSubmitting) && styles.pressed,
      ]}
      onPress={() => void handlePress()}
    >
      <Ionicons color={AuthColors.text} name="logo-google" size={14} />
      <Text style={styles.label}>Continue with Google</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: AuthColors.background,
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    height: 34,
    justifyContent: 'center',
    marginTop: 10,
  },
  label: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
});
