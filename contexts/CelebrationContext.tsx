import { ConfettiBurst } from '@/components/ConfettiBurst';
import React, { createContext, useCallback, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';

type CelebrationState = {
  id: number;
  /** Position au centre de l'écran par défaut. */
  x?: number;
  y?: number;
};

type CelebrationContextType = {
  /** Déclenche une volée de particules (centrée par défaut). */
  celebrate: () => void;
};

const CelebrationContext = createContext<CelebrationContextType | undefined>(undefined);

export function CelebrationProvider({ children }: { children: React.ReactNode }) {
  const [bursts, setBursts] = useState<CelebrationState[]>([]);

  const celebrate = useCallback(() => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id }]);
  }, []);

  const removeBurst = useCallback((id: number) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  return (
    <CelebrationContext.Provider value={{ celebrate }}>
      {children}
      <View pointerEvents="none" style={styles.layer}>
        {bursts.map((b) => (
          <ConfettiBurst key={b.id} onDone={() => removeBurst(b.id)} />
        ))}
      </View>
    </CelebrationContext.Provider>
  );
}

export function useCelebration(): CelebrationContextType {
  const ctx = useContext(CelebrationContext);
  if (!ctx) throw new Error('useCelebration must be used within CelebrationProvider');
  return ctx;
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
});
