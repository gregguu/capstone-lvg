// reTerminal FastAPI backend URL — change if your Tailscale IP is different
export const API_BASE = 'http://100.80.88.108:8000'

export interface SensorResponse {
  sensor_id: string
  reading: string
}

export interface ActuatorResponse {
  actuator_id: string
  state: string
}

export async function readSensor(sensorId: string): Promise<SensorResponse> {
  const res = await fetch(`${API_BASE}/read/${sensorId}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<SensorResponse>
}

export async function controlActuator(
  actuatorId: string,
  state: string,
): Promise<ActuatorResponse> {
  const res = await fetch(`${API_BASE}/control/${actuatorId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<ActuatorResponse>
}
