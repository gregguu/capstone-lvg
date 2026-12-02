import { useState, useEffect } from "react";
import { LineChart } from "@mui/x-charts";

const ROOT = "http://127.0.0.1:8000"

function App() {
	const [temperature, setTemperature] = useState<number[]>([]);
	const [moisture, setMoisture] = useState<number[]>([]);
	const [fanOn, setFanOn] = useState(false);
	const [coilOn, setCoilOn] = useState(false);
	const [uvLampOn, setUvLampOn] = useState(false);
	const [waterPumpOn, setWaterPumpOn] = useState(false);

	const BUTTON_ON_CLASS = "px-4 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors";
	const BUTTON_OFF_CLASS = "px-4 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg";

	const refreshSensors = async () => {
		const temperatureResponse = await fetch(`${ROOT}/read/0`);
		const moistureResponse = await fetch(`${ROOT}/read/1`);
		const temperatureJson = await temperatureResponse.json();
		const moistureJson = await moistureResponse.json();

		setTemperature([...temperature, parseFloat(temperatureJson.temperature)])
		setMoisture([...moisture, parseFloat(moistureJson.moisture)])
	}

	const sendActuatorPost = (id: number) => {
		let state = "0";

		switch (id) {
			case 0:
				state = coilOn ? "1" : "0"
				break;
			case 1:
				state = fanOn ? "1" : "0"
				break;
			case 2:
				state = uvLampOn ? "1" : "0"
				break;
			case 3:
				state = waterPumpOn ? "1" : "0"
				break;
		}

		const body = {
			state: state
		}

		void fetch(`${ROOT}/control/${id}`, {
			method: "POST",
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(body)
		})
	}

	useEffect(() => {
		setTimeout(() => {
			void refreshSensors();
		}, 2000);
	}, [temperature]);

	useEffect(() => {
		sendActuatorPost(0);
	}, [coilOn]);

	useEffect(() => {
		sendActuatorPost(1);
	}, [fanOn]);

		useEffect(() => {
		sendActuatorPost(2);
	}, [uvLampOn]);

		useEffect(() => {
		sendActuatorPost(3);
	}, [waterPumpOn]);

	let coilButtonStyle = coilOn ? BUTTON_ON_CLASS : BUTTON_OFF_CLASS
	let fanButtonStyle = fanOn ? BUTTON_ON_CLASS : BUTTON_OFF_CLASS
	let lampButtonStyle = uvLampOn ? BUTTON_ON_CLASS : BUTTON_OFF_CLASS
	let pumpButtonStyle = waterPumpOn ? BUTTON_ON_CLASS : BUTTON_OFF_CLASS

	return (
		<div className="min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 text-gray-900">
			<div className="container mx-auto px-4 py-10 max-w-3xl">
				<h1 className="text-5xl font-bold text-center text-white mb-2 drop-shadow-lg">
					DASHBOARD
				</h1>
				<p className="text-xl text-center text-white/90 mb-10">
					You really thought I wouldn't just use the default styling?
				</p>

				<div style={{display: "flex", flexDirection: "row"}}>

				<div className="bg-white rounded-xl shadow-xl p-8 mb-8">
					<h2 className="text-2xl font-semibold text-indigo-600 mb-4">
						Actuators
					</h2>
					<div className="flex items-center gap-4" style={{display: "flex", flexDirection: "column"}}>
						<button
							onClick={() => setCoilOn(!coilOn)}
							className={coilButtonStyle}
						>
							COIL
						</button>
						<button
							onClick={() => setFanOn(!fanOn)}
							className={fanButtonStyle}
						>
							FAN
						</button>
						<button
							onClick={() => setUvLampOn(!uvLampOn)}
							className={lampButtonStyle}
						>
							LAMP
						</button>
						<button
							onClick={() => setWaterPumpOn(!waterPumpOn)}
							className={pumpButtonStyle}
						>
							PUMP
						</button>
					</div>
				</div>

				<div className="bg-white rounded-xl shadow-xl p-8 mb-8">
					<h2 className="text-2xl font-semibold text-indigo-600 mb-4">
						Sensors
					</h2>
					<ul className="space-y-3 text-gray-700">
						<p>Temperature (°C)</p>
						<LineChart
						series={[
							{
							data: temperature,
							},
						]}
						grid={{ vertical: true, horizontal: true }}
						height={170}
						width={475}
						/>
						<p>Moisture</p>
						<LineChart
						series={[
							{
							data: moisture,
							},
						]}
						grid={{ vertical: true, horizontal: true }}
						height={170}
						width={475}
						/>
					</ul>
				</div>
				</div>
			</div>
		</div>
	);
}

export default App;
