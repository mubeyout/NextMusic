import type { NM2Nav } from './router';

let current: NM2Nav | null = null;
export function setNM2Nav(nav: NM2Nav | null) { current = nav; }
export function nm2Nav() { return current; }

/** Compatibility bridge for data services and phone/car deep links; no legacy HD UI is mounted. */
export function nm2Navigate(name: string, params?: Record<string, any>) {
  const n = current; if (!n) return;
  const tab = params?.tab || params?.initialTab;
  const map: Record<string, string> = {
    Tabs: tab === '探索' || tab === 'explore' ? 'explore' : tab === '榜单' || tab === 'boards' ? 'boards' : tab === '播客' || tab === 'podcast' ? 'podcast' : tab === '我的' || tab === '我的音乐' || tab === 'mymusic' ? 'mymusic' : tab === '媒体库' || tab === 'library' ? 'library' : 'home',
    Home: 'home', Search: 'search', SearchResults: 'search', MediaLibs: 'library', LibraryList: 'library', MyLibrary: 'mymusic', MyFavorites: 'favorites', Recent: 'recent',
    Settings: 'settings', AllSettings: 'allsettings', Appearance: 'appearance', SettingsServer: 'server', SettingsSources: 'sources', SettingsFx: 'fx', SettingsDownloads: 'downloads', About: 'about', Manual: 'manual',
    Login: 'login', Signup: 'signup', Player: 'player', PlaylistDetail: 'playlist', AlbumDetail: 'album', ArtistDetail: 'artist', PublicLibrary: 'public', CloudLibrary: 'cloud', DeviceMusic: 'device', Downloads: 'downloads', Queue: 'queue', Comments: 'comments', Provider: 'provider', Providers: 'providers', Import: 'import', License: 'license',
  };
  const target = map[name] || name;
  if (target === 'player') n.openPlayer();
  else n.go(target as any, params);
}
