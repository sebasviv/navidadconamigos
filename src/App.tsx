import { lazy, Suspense } from 'react'
import { EVENT_CATALOG } from './data/event-catalog'
import { parseInvitationQuery } from './core/parse-invitation-query'
import { resolveInvitation } from './domain/usecases/resolve-invitation'
import Hero from './presentation/components/hero/Hero'
import AudioPlayer from './presentation/components/audio-player/AudioPlayer'
import Brands from './presentation/components/brands/Brands'
import Confirmation from './presentation/components/confirmation/Confirmation'
import EventPlan from './presentation/components/event-plan/EventPlan'
import Footer from './presentation/components/footer/Footer'
import Navigation from './presentation/components/navigation/Navigation'
import PersonalizedInvitation from './presentation/components/personalized-invitation/PersonalizedInvitation'
import styles from './App.module.scss'

const GuestVerification = lazy(
  () => import('./presentation/features/verification/GuestVerification'),
)

function App() {
  const path = window.location.pathname.replace(/\/+$/u, '') || '/'
  if (path === '/verification') {
    return (
      <Suspense
        fallback={<main className={styles.verificationLoading}>Cargando...</main>}
      >
        <GuestVerification />
      </Suspense>
    )
  }

  const query = parseInvitationQuery(window.location.search)
  const invitation = resolveInvitation(
    query.eventValue,
    query.primaryGuestName,
    query.guestNameAlias,
    EVENT_CATALOG,
  )

  return (
    <>
      <main className={styles.appShell}>
        <Navigation hasEvent={invitation.event !== null} />
        <Hero
          event={invitation.event}
          guestName={invitation.guestName}
          shared={EVENT_CATALOG.shared}
        />
        {invitation.guestName !== null && (
          <PersonalizedInvitation guestName={invitation.guestName} />
        )}
        {invitation.event !== null && (
          <EventPlan event={invitation.event} shared={EVENT_CATALOG.shared} />
        )}
        <Confirmation
          event={invitation.event}
          invitedName={query.primaryGuestName}
          shared={EVENT_CATALOG.shared}
        />
        {invitation.event !== null && <Brands />}
      </main>
      <Footer
        title={invitation.event?.footerTitle ?? EVENT_CATALOG.shared.footerTitle}
      />
      <AudioPlayer />
    </>
  )
}

export default App
