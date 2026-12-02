import { AppState, NativeModules, Platform } from 'react-native';
import type { Settings as FBSettings, AppEventsLogger as FBAppEventsLogger } from 'react-native-fbsdk-next';

// Meta ad attribution (Android and iOS): install attribution comes from the Facebook SDK's automatic app-activate event
// (Play Install Referrer / SKAdNetwork), and the page forwards a few in-game milestones through the bridge ({ t: 'adEvent', name }) so a campaign
// can optimise for installs that actually play. The app id + client token live in strings.xml (Android) and Info.plist (iOS). iOS asks App Tracking Transparency first and hands the answer to the SDK.
// Every call is wrapped: measurement must never crash the game. A binary built before the SDK was added has no native module, so
// the require is guarded.
type FBSDK = { Settings: typeof FBSettings; AppEventsLogger: typeof FBAppEventsLogger };
let fbCache: FBSDK | null | undefined;
function fb(): FBSDK | null {
  if (fbCache !== undefined) { return fbCache; }
  try { fbCache = require('react-native-fbsdk-next') as FBSDK; } catch { fbCache = null; }
  return fbCache;
}

let on = false;
type AttBridge = { getConfig(): Promise<{ meta: boolean }>; requestTrackingPermission(): Promise<string> };
/** Start the Meta SDK once, on launch. On iOS the ATT prompt comes first. */
export async function initAttribution(): Promise<void> {
  if (on) { return; }
  try {
    const s = fb()?.Settings; if (!s) { return; }
    if (Platform.OS === 'ios') {
      const br = NativeModules.Attribution as AttBridge | undefined;
      if (!br) { console.warn('[attribution] native Attribution module missing: ATT prompt skipped'); }
      const cfg = await br?.getConfig().catch(() => null);
      if (br && !cfg?.meta) { console.warn('[attribution] FacebookAppID / FacebookClientToken missing from Info.plist'); return; }
      // iOS ignores the ATT request until the app is active (and a launch-time request often lands before that): wait for it, then a beat.
      if (AppState.currentState !== 'active') { await new Promise<void>((r) => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active') { sub.remove(); r(); } }); }); }
      await new Promise<void>((r) => setTimeout(r, 1200));
      let ok = false; try { ok = (await br?.requestTrackingPermission()) === 'authorized'; } catch { ok = false; }
      s.setAdvertiserTrackingEnabled(__DEV__ ? true : ok);
    }
    s.setAutoLogAppEventsEnabled(true);
    s.initializeSDK();
    on = true;
  } catch { /* never crash the game on attribution setup */ }
}

// The only events the page may send: standard Meta names, so campaigns can optimise for them.
const ALLOWED: Record<string, string> = {
  tutorial_completion: 'fb_mobile_tutorial_completion',   // the player got through the camera set-up
  level_achieved: 'fb_mobile_level_achieved',             // the player finished a game
};
export function logAdEvent(name: string): void {
  try {
    const ev = ALLOWED[name]; if (!on || !ev) { return; }
    fb()?.AppEventsLogger.logEvent(ev);
  } catch { /* */ }
}
