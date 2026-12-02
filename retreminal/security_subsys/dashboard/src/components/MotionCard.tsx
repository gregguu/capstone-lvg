import { useState, useEffect, useCallback, useRef } from 'react'
import { readSensor } from '../api'
import styles from './MotionCard.module.css'

interface MotionCardProps {
  sensorId: string
  label: string
}

const DISPLAY_HOLD_MS = 3000 // keep "Motion detected" visible for 3 seconds

export default function MotionCard({ sensorId, label }: MotionCardProps) {
  const [motion, setMotion] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchReading = useCallback(async () => {
    setError(null)
    try {
      const data = await readSensor(sensorId)
      const detected = data.reading === 'Motion detected'

      if (detected) {
        // motion detected — show it and reset the hold timer
        setMotion(true)
        if (holdTimer.current) clearTimeout(holdTimer.current)
        holdTimer.current = setTimeout(() => setMotion(false), DISPLAY_HOLD_MS)
      }
      // if no motion, don't immediately clear — let the hold timer do it
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    }
  }, [sensorId])

  useEffect(() => {
    void fetchReading()
    const interval = setInterval(() => void fetchReading(), 1000)
    return () => {
      clearInterval(interval)
      if (holdTimer.current) clearTimeout(holdTimer.current)
    }
  }, [fetchReading])

  return (
    <div className={`${styles.card} ${motion ? styles.active : ''}`}>
      <div className={styles.header}>
        <span className={styles.icon}>👁</span>
        <span className={styles.label}>{label}</span>
        <span className={styles.status}>LIVE</span>
      </div>

      <div className={styles.indicator}>
        <div className={`${styles.dot} ${motion ? styles.dotOn : ''}`} />
        <span className={styles.value}>
          {error ? error : motion ? 'Motion Detected' : 'No Motion'}
        </span>
      </div>
    </div>
  )
}
