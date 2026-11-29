import { Platform } from 'react-native';
import type { Settings as FBSettings, AppEventsLogger as FBAppEventsLogger } from 'react-native-fbsdk-next';

// Meta ad attribution for the Android app: install attribution comes from the Facebook SDK's automatic app-activate event
// (Play Install Referrer), and the page forwards a few in-game milestones through the bridge ({ t: 'adEvent', name }) so a campaign
// can optimise for installs that actually play. The app id + client token live in strings.xml. Android only (see react-native.config.js).
// Every call is wrapped: measurement must never crash the game. A binary built before the SDK was added has no native module, so
// the require is guarded.
type FBSDK = { Settings: typeof FBSettings; AppEventsLogger: typeof FBAppEventsLogger };
let fbCache: FBSDK | null | undefined;
function fb(): FBSDK | null {
  if (fbCache !== undefined) { return fbCache; }
  try { fbCache = Platform.OS === 'android' ? (require('react-native-fbsdk-next') as FBSDK) : null; } catch { fbCache = null; }
  return fbCache;
}

let on = false;
/** Start the Meta SDK once, on launch. */
export function initAttribution(): void {
  if (on) { return; }
  try {
    const s = fb()?.Settings; if (!s) { return; }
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
