import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { haptic } from '@/lib/haptics';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

export function DatePickerField({ value, onChange, minimumDate, maximumDate }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [iosVisible, setIosVisible] = useState(false);

  const formatted = value.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const open = () => {
    haptic.light();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: 'date',
        minimumDate,
        maximumDate,
        onChange: (event, selected) => {
          if (event.type === 'set' && selected) {
            onChange(selected);
          }
        },
      });
    } else {
      setIosVisible(true);
    }
  };

  return (
    <>
      <TouchableOpacity style={styles.field} onPress={open} activeOpacity={0.7}>
        <IconSymbol name="calendar" size={16} color={theme.colors.primary} />
        <Text style={styles.fieldText}>{formatted}</Text>
        <IconSymbol name="chevron.right" size={14} color={theme.colors.textTertiary} />
      </TouchableOpacity>

      {Platform.OS === 'ios' && (
        <Modal
          transparent
          visible={iosVisible}
          animationType="fade"
          onRequestClose={() => setIosVisible(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setIosVisible(false)}>
            <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choisir une date</Text>
                <TouchableOpacity onPress={() => setIosVisible(false)} activeOpacity={0.7}>
                  <Text style={styles.modalDoneText}>OK</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={value}
                mode="date"
                display="spinner"
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                onChange={(_event, selected) => {
                  if (selected) onChange(selected);
                }}
                themeVariant={theme.mode === 'dark' ? 'dark' : 'light'}
                locale="fr-FR"
              />
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.primarySoft,
      borderRadius: radius.sm,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
    },
    fieldText: {
      flex: 1,
      color: colors.primary,
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'capitalize',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: theme.mode === 'dark' ? '#0d2438' : '#ffffff',
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingBottom: 30,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      paddingBottom: spacing.md,
    },
    modalTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    modalDoneText: {
      color: colors.primary,
      fontSize: 16,
      fontWeight: '700',
    },
  });
}
