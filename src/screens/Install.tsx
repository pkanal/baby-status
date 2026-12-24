import { routes } from '@/app/routes'
import { Button, Heading, NumberedSteps, Page, Panel } from '@/ui'

const iphone = [
  'Tap the Share button (square with an arrow).',
  'Scroll down and tap “Add to Home Screen”.',
  'Tap “Add”.',
  'Open the new app. Sign in with the same email and a new code.',
]

const android = ['Tap the menu (three dots) at the top right.', 'Tap “Add to Home screen”.', 'Tap “Add”.']

/** #/install the steps to add the page to the home screen, on iPhone and on Android. */
export function Install() {
  return (
    <Page title="Add to home screen" subtitle="Then the page opens like an app.">
      <Panel>
        <Heading level="section">iPhone (Safari)</Heading>
        <NumberedSteps steps={iphone} />
      </Panel>
      <Panel>
        <Heading level="section">Android (Chrome)</Heading>
        <NumberedSteps steps={android} />
      </Panel>
      <Button onClick={() => window.location.assign(routes.home.href)}>See the status</Button>
    </Page>
  )
}
