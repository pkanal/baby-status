/**
 * True in the app that a person added to the iPhone home screen. Only iPhone Safari sets
 * `navigator.standalone`. That app has its own storage, so it opens with no session.
 */
export function isIphoneApp(nav: object = navigator): boolean {
  return 'standalone' in nav && nav.standalone === true
}

/** True in Safari and the other browsers on iPhone, false in the home screen app and on other phones. */
export function isIphoneBrowser(nav: object = navigator): boolean {
  return 'standalone' in nav && nav.standalone === false
}
