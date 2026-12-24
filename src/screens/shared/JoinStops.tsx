import type { JoinStop } from '@/features/joinFlow'
import { Notice, Page } from '@/ui'

/** The text of each screen that ends a join. `{email}` is the person's email. */
const notices: Record<JoinStop, { emoji: string; title: string; text: string; note?: string }> = {
  not_on_list: {
    emoji: '🔒',
    title: 'You are not on this page yet',
    text: '{email} is not on the list.',
    note: 'To join, ask the parents for the shared link.',
  },
  bad_link: {
    emoji: '🔗',
    title: 'This link does not work',
    text: 'The link is wrong, or the parents made a new link. This one stopped working.',
    note: 'Please ask the parents for the current link.',
  },
  not_ready: {
    emoji: '🛠️',
    title: 'This page is not ready yet',
    text: 'The parents are still setting it up.',
    note: 'Please try again later.',
  },
  removed: {
    emoji: '⛔',
    title: 'This email cannot join',
    text: 'An admin removed {email} from this page.',
    note: 'If you think this is a mistake, ask the parents.',
  },
  // No page name, because the person is not a member.
  closed: {
    emoji: '🔒',
    title: 'This page is closed',
    text: 'Nobody new can join this page.',
  },
}

/** The full-page notice for a join that cannot go on. */
export function JoinStopNotice({ stop, email }: { stop: JoinStop; email: string }) {
  const { emoji, title, text, note } = notices[stop]
  // With no email, the text says "this email". A sentence that starts with it gets a capital.
  const filled = email === '' ? text.replace(/^\{email\}/, 'This email').replace('{email}', 'this email') : text.replace('{email}', email)
  return (
    <Page variant="center">
      <Notice emoji={emoji} title={title} text={filled} note={note} />
    </Page>
  )
}
