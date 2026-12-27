import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

/** In a browser, Skia has to load before the game. This is only for a quick look on a computer. */
export default function LevelInBrowser() {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/games/block-fit/LevelScreen')}
      opts={{ locateFile: (file: string) => `/${file}` }}
    />
  );
}
