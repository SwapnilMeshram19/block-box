// The browser version is in LevelRoute.web.tsx. Keep `.web` files out of src/app: Expo Router puts
// every file in this folder into the Android app, and browser-only code stops that build.
export { default } from '@/games/block-fit/LevelRoute';
