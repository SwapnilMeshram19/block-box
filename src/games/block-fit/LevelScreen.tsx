import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { BlockFitGame } from './BlockFitGame';
import { getLevel } from './levels';

/** Plays one level, or endless mode at /block-fit/endless. */
export default function LevelScreen() {
  const params = useLocalSearchParams<{ level: string }>();
  const id = Number(params.level);
  const [attempt, setAttempt] = useState({ level: params.level, count: 0 });
  const count = attempt.level === params.level ? attempt.count : 0;
  const level = params.level === 'endless' ? null : getLevel(id);
  if (level === undefined) return <Redirect href="/block-fit" />;

  const hasNext = getLevel(id + 1) !== undefined;
  return (
    <BlockFitGame
      key={`${params.level}-${count}`}
      level={level}
      intro={count === 0}
      onRestart={() => setAttempt({ level: params.level, count: count + 1 })}
      onNext={hasNext ? () => router.setParams({ level: String(id + 1) }) : null}
      onLevels={() => router.dismissTo('/block-fit')}
    />
  );
}
