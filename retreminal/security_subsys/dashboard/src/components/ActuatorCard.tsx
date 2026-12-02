import { useState, useCallback } from 'react'
import { controlActuator } from '../api'
import styles from './ActuatorCard.module.css'

interface ActuatorCardProps {
  label: string
  actuatorId: string
  icon: string
  supportsPulse?: boolean
  states?: [string, string]  // custom state labels e.g. ["lock", "unlock"]
}

export default function ActuatorCard({
  label,
  actuatorId,
  icon,
  supportsPulse = false,
  states = ['on', 'off'],
}: ActuatorCardProps) {
  const [state, setState] = useState<string>(states[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sendCommand = useCallback(async (newState: string) => {
    setLoading(true)
    setError(null)
    try {
      const data = await controlActuator(actuatorId, newState)
      setState(data.state)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [actuatorId])

  const isActiveState = state === states[1]  // second state = "active" (on/unlock)

  return (
    <div className={`${styles.card} ${isActiveState ? styles.cardOn : ''}`}>
      <div className={styles.header}>
        <span className={styles.icon}>{icon}</span>
        <span className={styles.label}>{label}</span>
        <span className={`${styles.stateBadge} ${isActiveState ? styles.on : styles.off}`}>
          {state.toUpperCase()}
        </span>
      </div>

      <div className={styles.indicator}>
        <div className={`${styles.dot} ${isActiveState ? styles.dotOn : ''}`} />
        <span className={styles.indicatorText}>
          {loading ? 'SENDING...' : isActiveState ? 'ACTIVE' : 'STANDBY'}
        </span>
      </div>

      {error && <span className={styles.error}>{error}</span>}

      <div className={styles.controls}>
        <button
          className={`${styles.btn} ${styles.btnOn}`}
          onClick={() => void sendCommand(states[1])}
          disabled={loading || state === states[1]}
        >
          {states[1].toUpperCase()}
        </button>
        <button
          className={`${styles.btn} ${styles.btnOff}`}
          onClick={() => void sendCommand(states[0])}
          disabled={loading || state === states[0]}
        >
          {states[0].toUpperCase()}
        </button>
        {supportsPulse && (
          <button
            className={`${styles.btn} ${styles.btnPulse}`}
            onClick={() => void sendCommand('pulse')}
            disabled={loading}
          >
            PULSE
          </button>
        )}
      </div>
    </div>
  )
}
