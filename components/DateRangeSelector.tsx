import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type DateRange = '7d' | '30d' | 'month' | 'year' | 'all';

interface DateRangeSelectorProps {
  selected: DateRange;
  onSelect: (range: DateRange) => void;
}

const DATE_RANGES = [
  { key: '7d' as DateRange, label: '7 jours', icon: '📅' },
  { key: '30d' as DateRange, label: '30 jours', icon: '📆' },
  { key: 'month' as DateRange, label: 'Ce mois', icon: '🗓️' },
  { key: 'year' as DateRange, label: 'Cette année', icon: '📊' },
  { key: 'all' as DateRange, label: 'Tout', icon: '∞' },
];

export const DateRangeSelector: React.FC<DateRangeSelectorProps> = ({ selected, onSelect }) => {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {DATE_RANGES.map((range) => (
          <TouchableOpacity
            key={range.key}
            style={[
              styles.rangeButton,
              selected === range.key && styles.rangeButtonSelected,
            ]}
            onPress={() => onSelect(range.key)}
            activeOpacity={0.7}
          >
            <Text style={styles.rangeIcon}>{range.icon}</Text>
            <Text
              style={[
                styles.rangeLabel,
                selected === range.key && styles.rangeLabelSelected,
              ]}
            >
              {range.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  rangeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    gap: 8,
  },
  rangeButtonSelected: {
    backgroundColor: 'rgba(96, 165, 250, 0.3)',
    borderColor: '#60a5fa',
    borderWidth: 2,
  },
  rangeIcon: {
    fontSize: 16,
  },
  rangeLabel: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '500',
  },
  rangeLabelSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
