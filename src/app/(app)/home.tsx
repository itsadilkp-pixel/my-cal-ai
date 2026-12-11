import { Gate } from '@/components/gate';
import { HomeScreen } from '@/components/home-screen';

// Home renders behind the Gate: signed out, it sends the visitor to onboarding.
export default function HomeRoute() {
  return (
    <Gate>
      <HomeScreen />
    </Gate>
  );
}
