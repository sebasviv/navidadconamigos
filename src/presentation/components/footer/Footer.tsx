import { DEVELOPER_CREDIT } from '../../../data/experience-content'
import FloatingParticles from '../floating-particles/FloatingParticles'
import AvorelCoreSignature from './AvorelCoreSignature'
import styles from './Footer.module.scss'

interface FooterProps {
  title: string
}

function Footer({ title }: FooterProps) {
  return (
    <footer className={styles.footer}>
      <FloatingParticles />
      <div className={styles.content}>
        <div className={styles.event}>
          <p className={styles.title}>{title}</p>
          <p>Una celebración para compartir entre amigos.</p>
        </div>
        <div className={styles.creatorFooter}>
          <AvorelCoreSignature />
          <div className={styles.credits}>
            <p className={styles.creditLabel}>Designed &amp; Developed by</p>
            <p className={styles.creditName}>
              {DEVELOPER_CREDIT.author} ·{' '}
              <a href={DEVELOPER_CREDIT.url} target="_blank" rel="noopener noreferrer">
                {DEVELOPER_CREDIT.company}
                <span className={styles.visuallyHidden}>
                  {' '}
                  (se abre en una nueva pestaña)
                </span>
              </a>
            </p>
            <p className={styles.copyright}>
              © {DEVELOPER_CREDIT.year} {DEVELOPER_CREDIT.company}. Todos los derechos
              reservados.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
