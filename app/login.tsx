import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { haptic } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function LoginScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleLogin = async () => {
    if (!email || !password) {
      haptic.warning();
      toast.warning('Veuillez remplir tous les champs');
      return;
    }
    if (!isValidEmail(email)) {
      haptic.warning();
      toast.warning('Veuillez entrer un email valide');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) {
      haptic.error();
      toast.error(error.message);
    } else {
      haptic.success();
      router.replace('/(tabs)');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInDown.duration(420).springify().damping(16)}
          style={styles.brand}
        >
          <Text style={styles.eyebrow}>MoneySpy</Text>
          <Text style={styles.title}>
            Ton budget,{'\n'}
            <Text style={styles.titleAccent}>jour par jour.</Text>
          </Text>
          <Text style={styles.tagline}>
            Suis tes dépenses, ton reste à vivre, et ce qui te reste avant la paie.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(380).delay(120).springify().damping(18)}
          style={styles.form}
        >
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="vous@exemple.com"
              placeholderTextColor={theme.colors.textMuted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              editable={!loading}
              underlineColorAndroid="transparent"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Mot de passe</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="••••••••"
                placeholderTextColor={theme.colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoComplete="password"
                editable={!loading}
                underlineColorAndroid="transparent"
              />
              <TouchableOpacity
                onPress={() => setShowPassword((s) => !s)}
                hitSlop={12}
                activeOpacity={0.6}
                style={styles.eyeButton}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                }
              >
                <IconSymbol
                  name={showPassword ? 'eye.slash.fill' : 'eye.fill'}
                  size={16}
                  color={theme.colors.textTertiary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Se connecter"
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.textOnPrimary} />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.buttonText}>Continuer</Text>
                <IconSymbol
                  name="arrow.right"
                  size={14}
                  color={theme.colors.textOnPrimary}
                  weight="bold"
                />
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(380).delay(240).springify().damping(20)}
          style={styles.footer}
        >
          <Text style={styles.footerText}>
            Connexion chiffrée. Tes données ne sortent pas de ton appareil sauf pour
            la sync.
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: spacing.xl,
      paddingTop: 120,
      paddingBottom: spacing.xxxl,
      justifyContent: 'space-between',
    },
    brand: {
      marginBottom: spacing.xxxl * 1.5,
    },
    eyebrow: {
      color: colors.textTertiary,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 2,
      textTransform: 'uppercase',
      marginBottom: spacing.lg,
    },
    title: {
      color: colors.text,
      fontSize: 44,
      fontWeight: '800',
      letterSpacing: -1.5,
      lineHeight: 50,
      marginBottom: spacing.lg,
    },
    titleAccent: {
      color: colors.primary,
    },
    tagline: {
      color: colors.textSecondary,
      fontSize: 15,
      lineHeight: 22,
      maxWidth: 320,
    },
    form: {
      gap: spacing.lg,
    },
    field: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingBottom: spacing.sm,
    },
    fieldLabel: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    input: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '500',
      paddingVertical: 8,
      paddingHorizontal: 0,
      backgroundColor: 'transparent',
    },
    passwordRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    eyeButton: {
      paddingHorizontal: spacing.sm,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: radius.sm,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: spacing.lg,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    buttonText: {
      color: colors.textOnPrimary,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 0.3,
    },
    footer: {
      marginTop: spacing.xxxl,
    },
    footerText: {
      color: colors.textTertiary,
      fontSize: 11,
      lineHeight: 16,
      textAlign: 'center',
    },
  });
}
