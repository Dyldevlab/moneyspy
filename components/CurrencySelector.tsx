import { IconSymbol } from '@/components/ui/icon-symbol';
import { Currency, useCurrency } from '@/contexts/CurrencyContext';
import { useTheme } from '@/contexts/ThemeContext';
import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  if (hours < 24) return `il y a ${hours}h`;
  return `il y a ${days}j`;
}

export function CurrencySelector() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { currency, currencies, ratesUpdatedAt, setCurrency } = useCurrency();
  const [modalVisible, setModalVisible] = useState(false);

  const handleSelect = (selected: Currency) => {
    setCurrency(selected);
    setModalVisible(false);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.buttonText}>
          {currency.symbol} {currency.code}
        </Text>
        <IconSymbol name="chevron.right" size={14} color={theme.colors.textTertiary} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choisir une devise</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
                activeOpacity={0.7}
              >
                <IconSymbol name="xmark" size={16} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.currencyList}>
              {currencies.map((curr) => {
                const isSelected = curr.code === currency.code;
                return (
                  <TouchableOpacity
                    key={curr.code}
                    style={[styles.currencyItem, isSelected && styles.currencyItemSelected]}
                    onPress={() => handleSelect(curr)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.currencyInfo}>
                      <View style={styles.symbolBubble}>
                        <Text style={styles.currencySymbol}>{curr.symbol}</Text>
                      </View>
                      <View>
                        <Text style={styles.currencyCode}>{curr.code}</Text>
                        <Text style={styles.currencyName}>{curr.name}</Text>
                      </View>
                    </View>
                    {isSelected && (
                      <IconSymbol
                        name="checkmark.circle.fill"
                        size={20}
                        color={theme.colors.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.rateInfo}>
              <Text style={styles.rateText}>
                1 EUR = {currency.rate.toFixed(2)} {currency.symbol}
                {ratesUpdatedAt ? ` · maj ${formatRelativeTime(ratesUpdatedAt)}` : ''}
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderRadius: radius.full,
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      gap: 6,
    },
    buttonText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '600',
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
      maxHeight: '80%',
      paddingBottom: 30,
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: radius.full,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    modalTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    closeButton: {
      width: 32,
      height: 32,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    currencyList: {
      maxHeight: 400,
    },
    currencyItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
    },
    currencyItemSelected: {
      backgroundColor: colors.primarySoft,
    },
    currencyInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    symbolBubble: {
      width: 40,
      height: 40,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    currencySymbol: {
      fontSize: 18,
      color: colors.text,
      fontWeight: '700',
    },
    currencyCode: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    currencyName: {
      color: colors.textTertiary,
      fontSize: 12,
      marginTop: 1,
    },
    rateInfo: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      backgroundColor: colors.primarySoft,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    rateText: {
      color: colors.primary,
      fontSize: 12,
      textAlign: 'center',
      fontWeight: '500',
    },
  });
}
