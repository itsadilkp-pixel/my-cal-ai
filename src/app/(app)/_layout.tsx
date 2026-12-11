import { NativeTabs } from 'expo-router/unstable-native-tabs';

// The signed-in tabs. Every tab renders behind the Gate, which decides between
// onboarding and the app. Home is first, so it is where a signed-in launch lands.

export default function AppLayout() {
  return (
    <NativeTabs
      backgroundColor="#FEFDFD"
      iconColor={{ default: '#9A9AA2', selected: '#000000' }}
      labelStyle={{ default: { color: '#9A9AA2' }, selected: { color: '#000000' } }}
      indicatorColor="#000000"
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md={{ default: 'home', selected: 'home' }} />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="scan">
        <NativeTabs.Trigger.Icon sf={{ default: 'camera', selected: 'camera.fill' }} md={{ default: 'photo_camera', selected: 'photo_camera' }} />
        <NativeTabs.Trigger.Label>Scan</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md={{ default: 'person', selected: 'person' }} />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
