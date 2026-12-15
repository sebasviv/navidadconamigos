import { QRCodeCanvas } from 'qrcode.react'
import { motion, useReducedMotion } from 'framer-motion'
import { useRef, useState } from 'react'
import type { DigitalAccessPass as DigitalAccessPassData } from '../../../domain/entities/rsvp'
import { downloadAccessPassImage } from '../../../infrastructure/access-pass-download'
import styles from './DigitalAccessPass.module.scss'

interface DigitalAccessPassProps {
  readonly accessPass: DigitalAccessPassData
  readonly recovered?: boolean
  readonly persistenceWarning?: string
}

function DigitalAccessPass({
  accessPass,
  recovered = false,
  persistenceWarning,
}: DigitalAccessPassProps) {
  const qrRef = useRef<HTMLCanvasElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const fullName = `${accessPass.firstName} ${accessPass.lastName}`

  const download = async () => {
    if (downloading || qrRef.current === null) return

    setDownloading(true)
    setDownloadError('')
    try {
      await downloadAccessPassImage(accessPass, qrRef.current)
    } catch {
      setDownloadError(
        'No pudimos guardar la entrada. Toma una captura de pantalla para presentarla al ingresar.',
      )
    } finally {
      setDownloading(false)
    }
  }

  return (
    <motion.article
      animate={{ opacity: 1, y: 0 }}
      aria-label="Entrada digital"
      className={styles.pass}
      data-event-id={accessPass.eventId}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
    >
      <div className={styles.header}>Christmas Rooftop Experience 2026</div>
      <div className={styles.status}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16.5 8.5" />
        </svg>
        Asistencia confirmada
      </div>
      {recovered && (
        <div className={styles.recoveryMessage}>
          <p>¡Ya estás en la lista!</p>
          <span>
            Ya habías registrado tus datos. Aquí tienes nuevamente tu entrada.
          </span>
        </div>
      )}
      <h3 className={styles.eventName}>{accessPass.eventName}</h3>
      <p className={styles.guestLabel}>Entrada digital para</p>
      <p className={styles.guestName}>{fullName}</p>

      <div className={styles.divider} aria-hidden="true">
        <span />
      </div>

      <div className={styles.qrWrap}>
        <QRCodeCanvas
          aria-label="Código QR de acceso"
          bgColor="#ffffff"
          fgColor="#000000"
          level="H"
          marginSize={4}
          ref={qrRef}
          size={240}
          value={`ROOFTOP:${accessPass.accessToken}`}
        />
      </div>

      <p className={styles.accessCopy}>Entrada personal</p>
      <p className={styles.consecutive}>
        Registro #{String(accessPass.id).padStart(4, '0')}
      </p>
      <p className={styles.instructions}>
        Presenta este código QR al ingresar. No compartas tu entrada con otra persona.
      </p>
      <button
        className={styles.download}
        disabled={downloading}
        onClick={() => void download()}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 3v12m-5-5 5 5 5-5M4 20h16" />
        </svg>
        {downloading ? 'Guardando entrada...' : 'Guardar mi entrada'}
      </button>
      <p className={styles.instructions}>
        Guarda tu entrada o toma una captura de pantalla para presentarla al ingresar.
      </p>
      {persistenceWarning && (
        <p className={styles.warning} role="status">
          {persistenceWarning}
        </p>
      )}
      {downloadError && (
        <p className={styles.downloadError} role="alert">
          {downloadError}
        </p>
      )}
    </motion.article>
  )
}

export default DigitalAccessPass
