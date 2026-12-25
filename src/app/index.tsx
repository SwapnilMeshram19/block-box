import { Redirect } from 'expo-router';

/** The home screen comes in step 2. Until then the app opens on Block fit. */
export default function Index() {
  return <Redirect href="/block-fit" />;
}
