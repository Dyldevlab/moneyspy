// Native SF Symbols on iOS, MaterialIcons fallback for Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView, SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, Platform, StyleProp, TextStyle, ViewStyle } from 'react-native';

type IconMapping = Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>;
type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  // Navigation
  'house.fill': 'home',
  'tag.fill': 'label',
  'chart.bar.fill': 'bar-chart',

  // Chrome UI
  'gearshape.fill': 'settings',
  'gear': 'settings',
  'xmark': 'close',
  'plus': 'add',
  'plus.circle.fill': 'add-circle',
  'chevron.left': 'chevron-left',
  'chevron.right': 'chevron-right',
  'arrow.left': 'arrow-back',
  'trash': 'delete-outline',
  'trash.fill': 'delete',
  'pencil': 'edit',
  'square.and.pencil': 'edit',
  'magnifyingglass': 'search',
  'ellipsis': 'more-horiz',
  'checkmark': 'check',
  'checkmark.circle.fill': 'check-circle',
  'exclamationmark.triangle.fill': 'warning',
  'info.circle': 'info-outline',
  'info.circle.fill': 'info',

  // Financial
  'arrow.up': 'arrow-upward',
  'arrow.down': 'arrow-downward',
  'arrow.up.right': 'trending-up',
  'arrow.down.right': 'trending-down',
  'creditcard.fill': 'credit-card',
  'eurosign.circle.fill': 'euro',
  'banknote': 'payments',
  'wallet.pass.fill': 'account-balance-wallet',

  // Misc
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'person.fill': 'person',
  'person.circle.fill': 'account-circle',
  'arrow.right': 'arrow-forward',
  'arrow.right.square': 'logout',
  'arrow.up.arrow.down': 'swap-vert',
  'square.and.arrow.up': 'ios-share',
  'doc.text': 'description',
  'doc.on.doc': 'content-copy',
  'doc.viewfinder': 'document-scanner',
  'qrcode.viewfinder': 'qr-code-scanner',
  'camera.fill': 'photo-camera',
  'arrow.clockwise': 'refresh',
  'bell.fill': 'notifications',
  'sparkles': 'auto-awesome',
  'sun.max.fill': 'light-mode',
  'moon.fill': 'dark-mode',
  'lock.fill': 'lock',
  'envelope.fill': 'mail',
  'eye.fill': 'visibility',
  'eye.slash.fill': 'visibility-off',
  'calendar': 'calendar-today',
  'clock': 'access-time',
  'arrow.triangle.2.circlepath': 'autorenew',
} as IconMapping;

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
  weight = 'regular',
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<ViewStyle | TextStyle>;
  weight?: SymbolWeight;
}) {
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        name={name}
        size={size}
        tintColor={color}
        weight={weight}
        style={style as StyleProp<ViewStyle>}
      />
    );
  }

  return (
    <MaterialIcons
      color={color}
      size={size}
      name={MAPPING[name]}
      style={style as StyleProp<TextStyle>}
    />
  );
}
