import { useEffect, useRef } from 'react'
import { routes } from '@/app/routes'
import { usePush } from '@/features/usePush'
import { Button, Emoji, ErrorBox, Heading, NumberedSteps, Panel, Text, TextLink } from '@/ui'

const android = ['Tap the icon left of the web address.', 'Tap “Permissions”, then “Notifications”.', 'Tap “Allow”. Then reload this page.']

const iphone = ['Open Settings, then “Notifications”.', 'Tap this app and turn on “Allow Notifications”.']

type AlertsPanelProps = {
  /** Loads the status again after a change. */
  reload: () => Promise<void>
}

/**
 * Alerts on this phone, on the status page: "Turn on alerts" or "Turn off alerts". A person who blocked
 * alerts sees how to allow them, and iPhone Safari shows the way to the home screen steps.
 */
export function AlertsPanel({ reload }: AlertsPanelProps) {
  const { view, pending, error, changed, turnOn, turnOff } = usePush(reload)
  const action = useRef<HTMLButtonElement>(null)

  // A tap replaces its own button, so focus goes to the one that is there now.
  useEffect(() => {
    if (changed > 0) action.current?.focus()
  }, [changed])

  if (view === null) return null
  return (
    <Panel size="sm">
      {view === 'off' && (
        <>
          <Heading level="section">
            <Emoji>🔔</Emoji> Phone alerts
          </Heading>
          <Text>Get an alert on this phone when the stage moves or a parent posts an update.</Text>
          {error !== null && <ErrorBox text={error} />}
          <Button ref={action} size="sm" pending={pending} onClick={turnOn}>
            Turn on alerts
          </Button>
        </>
      )}
      {view === 'on' && (
        <>
          <Heading level="section">
            <Emoji>🔔</Emoji> Alerts are on
          </Heading>
          <Text>This phone gets an alert when the stage moves or a parent posts an update.</Text>
          {error !== null && <ErrorBox text={error} />}
          <TextLink ref={action} pending={pending} onClick={turnOff}>
            Turn off alerts
          </TextLink>
        </>
      )}
      {view === 'blocked' && (
        <>
          <Heading level="section">
            <Emoji>🔕</Emoji> Alerts are blocked
          </Heading>
          <Text>Your phone blocks alerts from this page. You can allow them again in the phone settings.</Text>
          <Heading level="sub">Android (Chrome)</Heading>
          <NumberedSteps variant="plain" steps={android} />
          <Heading level="sub">iPhone (home screen app)</Heading>
          <NumberedSteps variant="plain" steps={iphone} />
        </>
      )}
      {view === 'install-first' && (
        <>
          <Heading level="section">
            <Emoji>📲</Emoji> Add to home screen first
          </Heading>
          <Text>iPhone sends alerts only to the home screen app, not to Safari. Add the page, then turn on alerts in the app.</Text>
          <TextLink href={routes.install.href}>Show me how</TextLink>
        </>
      )}
    </Panel>
  )
}
