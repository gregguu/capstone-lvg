import { useEffect, useRef, useCallback, useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  type ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { readSensor } from '../api'
import styles from './SensorGraph.module.css'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler)

const MAX_POINTS = 20

interface SensorGraphProps {
  label: string
  sensorId: string
  icon: string
  unit: string
  color: string
  bgColor: string
}

export default function SensorGraph({ label, sensorId, icon, unit, color, bgColor }: SensorGraphProps) {
  const [readings, setReadings] = useState<number[]>([])
  const [labels, setLabels] = useState<string[]>([])
  const [latest, setLatest] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchReading = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await readSensor(sensorId)
      const numericStr = data.reading.replace(unit, '').trim()
      const numeric = parseFloat(numericStr)
      const timeLabel = new Date().toLocaleTimeString()

      setLatest(data.reading)
      setReadings(prev => [...prev.slice(-(MAX_POINTS - 1)), numeric])
      setLabels(prev => [...prev.slice(-(MAX_POINTS - 1)), timeLabel])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    } finally {
      setLoading(false)
    }
  }, [sensorId, unit])

  useEffect(() => {
    void fetchReading()
    intervalRef.current = setInterval(() => void fetchReading(), 2000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchReading])

  const chartData = {
    labels,
    datasets: [
      {
        data: readings,
        borderColor: color,
        backgroundColor: bgColor,
        borderWidth: 2,
        pointRadius: 2,
        pointHoverRadius: 4,
        fill: true,
        tension: 0.4,
      },
    ],
  }

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => `${ctx.parsed.y}${unit}`,
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#4a5568',
          font: { size: 9 },
          maxTicksLimit: 5,
          maxRotation: 0,
        },
        grid: { color: '#1e2530' },
      },
      y: {
        ticks: {
          color: '#4a5568',
          font: { size: 10 },
          callback: val => `${val}${unit}`,
        },
        grid: { color: '#1e2530' },
      },
    },
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.icon}>{icon}</span>
        <span className={styles.label}>{label}</span>
        <span className={`${styles.status} ${loading ? styles.active : ''}`}>
          {error ? 'ERR' : loading ? 'READING' : 'LIVE'}
        </span>
      </div>

      <div className={styles.currentValue}>
        {error
          ? <span className={styles.error}>{error}</span>
          : <span style={{ color }}>{latest ?? '---'}</span>
        }
      </div>

      <div className={styles.chartWrapper}>
        {readings.length > 0
          ? <Line data={chartData} options={options} />
          : <div className={styles.noData}>Waiting for data...</div>
        }
      </div>
    </div>
  )
}
