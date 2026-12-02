import { useState, useEffect, useCallback, useRef } from 'react'
import { API_BASE } from '../api'
import styles from './FingerprintCard.module.css'

export default function FingerprintCard() {
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [enrollId, setEnrollId] = useState('')
  const [enrollStatus, setEnrollStatus] = useState<string | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [deleteId, setDeleteId] = useState('')
  const [deleteStatus, setDeleteStatus] = useState<string | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchScanningState = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/fingerprint/scanning`)
      const data = await res.json()
      setScanning(data.scanning)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { void fetchScanningState() }, [fetchScanningState])

  const toggleScanning = async () => {
    const newState = scanning ? 'off' : 'on'
    await fetch(`${API_BASE}/fingerprint/scanning`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: newState }),
    })
    setScanning(!scanning)
  }

  const scan = useCallback(async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch(`${API_BASE}/read/fingerprint`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setResult(data.reading)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    } finally {
      setLoading(false)
    }
  }, [])

  const pollEnrollStatus = useCallback(() => {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/fingerprint/enroll/status`)
        const data = await res.json()
        setEnrollStatus(data.message)
        if (data.status === 'success' || data.status === 'failed') {
          setEnrolling(false)
          if (pollRef.current) clearInterval(pollRef.current)
        }
      } catch { /* ignore */ }
    }, 1000)
  }, [])

  const enroll = async () => {
    const id = parseInt(enrollId)
    if (isNaN(id) || id < 1 || id > 127) {
      setEnrollStatus('Enter a valid ID (1-127)')
      return
    }
    setEnrolling(true)
    setEnrollStatus('Starting enrollment...')
    try {
      const res = await fetch(`${API_BASE}/fingerprint/enroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ finger_id: id }),
      })
      if (!res.ok) {
        const data = await res.json()
        setEnrollStatus(`Failed: ${data.detail}`)
        setEnrolling(false)
        return
      }
      pollEnrollStatus()
    } catch {
      setEnrollStatus('Error starting enrollment')
      setEnrolling(false)
    }
  }

  const deleteFingerprint = async () => {
    const id = parseInt(deleteId)
    if (isNaN(id) || id < 1 || id > 127) {
      setDeleteStatus('Enter a valid ID (1-127)')
      return
    }
    try {
      const res = await fetch(`${API_BASE}/fingerprint/enroll/${id}`, { method: 'DELETE' })
      const data = await res.json()
      setDeleteStatus(res.ok ? `Deleted ID ${id}` : `Failed: ${data.detail}`)
    } catch {
      setDeleteStatus('Error deleting')
    }
  }

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [])

  const isMatch = result?.includes('Match found')

  return (
    <div className={`${styles.card} ${isMatch ? styles.match : result && !isMatch ? styles.noMatch : ''}`}>
      <div className={styles.header}>
        <span className={styles.icon}>🔍</span>
        <span className={styles.label}>Fingerprint Scanner</span>
        <button
          className={`${styles.toggleBtn} ${scanning ? styles.toggleOn : styles.toggleOff}`}
          onClick={() => void toggleScanning()}
        >
          {scanning ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className={styles.result}>
        {loading && <span className={styles.scanning}>Place finger on sensor...</span>}
        {!loading && result && <span className={isMatch ? styles.matchText : styles.noMatchText}>{result}</span>}
        {!loading && !result && <span className={styles.idle}>{scanning ? 'Ready to scan' : 'Scanner disabled'}</span>}
        {error && <span className={styles.errorText}>{error}</span>}
      </div>

      <button
        className={styles.scanBtn}
        onClick={() => void scan()}
        disabled={loading || !scanning}
      >
        {loading ? 'Scanning...' : 'Scan Fingerprint'}
      </button>

      <div className={styles.divider} />

      <div className={styles.enrollSection}>
        <div className={styles.enrollLabel}>Enroll New Fingerprint</div>
        <div className={styles.enrollRow}>
          <input
            className={styles.input}
            type="number"
            min={1}
            max={127}
            placeholder="ID (1-127)"
            value={enrollId}
            onChange={e => setEnrollId(e.target.value)}
          />
          <button
            className={styles.enrollBtn}
            onClick={() => void enroll()}
            disabled={enrolling}
          >
            {enrolling ? 'Working...' : 'Enroll'}
          </button>
        </div>
        {enrollStatus && (
          <span className={`${styles.statusText} ${enrollStatus.includes('success') ? styles.successText : ''}`}>
            {enrollStatus}
          </span>
        )}
      </div>

      <div className={styles.enrollSection}>
        <div className={styles.enrollLabel}>Delete Fingerprint</div>
        <div className={styles.enrollRow}>
          <input
            className={styles.input}
            type="number"
            min={1}
            max={127}
            placeholder="ID (1-127)"
            value={deleteId}
            onChange={e => setDeleteId(e.target.value)}
          />
          <button className={styles.deleteBtn} onClick={() => void deleteFingerprint()}>
            Delete
          </button>
        </div>
        {deleteStatus && <span className={styles.statusText}>{deleteStatus}</span>}
      </div>
    </div>
  )
}
