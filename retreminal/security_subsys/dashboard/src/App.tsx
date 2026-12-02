import MotionCard from './components/MotionCard'
import FingerprintCard from './components/FingerprintCard'
import ActuatorCard from './components/ActuatorCard'
import './App.css'

export default function App() {
  return (
    <div className="app">
      <header className="header">
        <h1 className="title">Control<span className="titleAccent"> Center</span></h1>
        <div className="pill">● ONLINE</div>
      </header>

      <main className="main">
        <div className="sectionLabel">Sensors</div>
        <div className="grid">
          <FingerprintCard />
          <MotionCard sensorId="motion" label="Motion Sensor" />
        </div>

        <div className="sectionLabel">Actuators</div>
        <div className="grid">
          <ActuatorCard
            label="Door Lock"
            actuatorId="servo"
            icon="🔒"
            states={['lock', 'unlock']}
          />
        </div>
      </main>

      <footer className="footer">
        <span>Connected Objects — Project</span>
        <span>API: http://100.80.88.108:8000</span>
      </footer>
    </div>
  )
}
