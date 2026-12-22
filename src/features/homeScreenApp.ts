/**
 * True in the app that a person added to the iPhone home screen. Only iPhone Safari sets
 * `navigator.standalone`. That app has its own storage, so it opens with no session.
 */
export function isIphoneApp(nav: object = navigator): boolean {
  return 'standalone' in nav && nav.standalone === true
}
