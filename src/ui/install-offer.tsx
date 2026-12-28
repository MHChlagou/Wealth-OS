import { use, useState } from 'react'
import { Download, Share, Smartphone, SquarePlus } from 'lucide-react'
import { I18nContext } from '../i18n-context'
import { askToInstall, dismissInstall, isInstallDismissed, useInstallWay } from '../install'
import { Button } from './controls'
import { Card, CardHead } from './display'

function InstallButton() {
  const { tr } = use(I18nContext)
  return (
    <Button variant="primary" onClick={() => void askToInstall().catch(() => undefined)}>
      <Download size={18} /> {tr('Install')}
    </Button>
  )
}
function AppleSteps() {
  const { tr } = use(I18nContext)
  return (
    <>
      <ol className="install-steps">
        <li>
          <Share size={20} /> <span>{tr('Press Share in your browser.')}</span>
        </li>
        <li>
          <SquarePlus size={20} /> <span>{tr('Choose “Add to Home Screen”, then Add.')}</span>
        </li>
      </ol>
      <p className="fine-print">
        {tr(
          'On iPhone and iPad the installed app starts empty. If you have records here, export a backup first and import it there.',
        )}
      </p>
    </>
  )
}

/** An offer among other content. Only shown where it leads somewhere, until it is declined. */
export function InstallOffer() {
  const { tr } = use(I18nContext)
  const way = useInstallWay()
  const [dismissed, setDismissed] = useState(isInstallDismissed)
  if (dismissed || (way !== 'prompt' && way !== 'ios')) return null
  return (
    <section className="panel">
      <h2>
        <Smartphone size={20} /> {tr('Install the app')}
      </h2>
      <p>{tr('Its own icon, full screen, and it opens without a connection.')}</p>
      {way === 'ios' && <AppleSteps />}
      <div className="actions">
        {way === 'prompt' && <InstallButton />}
        <Button
          variant="ghost"
          onClick={() => {
            dismissInstall()
            setDismissed(true)
          }}
        >
          {tr('Not now')}
        </Button>
      </div>
    </section>
  )
}

/** Always there in Settings, whatever the browser can do. */
export function InstallCard() {
  const { tr } = use(I18nContext)
  const way = useInstallWay()
  return (
    <Card>
      <CardHead
        title={tr('Install the app')}
        description={
          way === 'installed'
            ? tr('The app is installed on this device.')
            : tr('Its own icon, full screen, and it opens without a connection.')
        }
      >
        {way === 'prompt' && <InstallButton />}
      </CardHead>
      {way === 'ios' && <AppleSteps />}
      {way === 'manual' && (
        <p>
          {tr(
            'Open the menu of your browser and choose Install, or Add to Home Screen. If neither is there, the app may be installed already, or this browser cannot install it.',
          )}
        </p>
      )}
    </Card>
  )
}
