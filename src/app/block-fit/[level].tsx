import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { BlockFitGame } from '@/games/block-fit/BlockFitGame';
import { getLevel } from '@/games/block-fit/levels';

export default function BlockFitLevel() {
  const params = useLocalSearchParams<{ level: string }>();
  const id = Number(params.level);
  const [attempt, setAttempt] = useState(0);
  const level = getLevel(id);
  if (!level) return <Redirect href="/block-fit" />;

  const hasNext = getLevel(id + 1) !== undefined;
  return (
    <BlockFitGame
      key={`${id}-${attempt}`}
      level={level}
      onRestart={() => setAttempt((n) => n + 1)}
      onNext={hasNext ? () => router.setParams({ level: String(id + 1) }) : null}
      onLevels={() => router.dismissTo('/block-fit')}
    />
  );
}
