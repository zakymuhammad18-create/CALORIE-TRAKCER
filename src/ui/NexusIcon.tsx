import type { Tab } from './App';
const icons: Record<Tab, string> = {
  beranda: 'home', catat: 'food', harian: 'telemetry', rekomendasi: 'atlas', air: 'water', puasa: 'clock', profil: 'target',
};
export function NexusIcon({tab, active = false}: {tab: Tab; active?: boolean}) {
  const id = icons[tab];
  return <img className="nexus-nav-svg" src={`/quantum/icon-${id}-${active ? 'active' : 'default'}.svg`} alt="" aria-hidden="true" />;
}
