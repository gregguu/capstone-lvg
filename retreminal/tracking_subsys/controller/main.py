# def main():
#     print("Hello from controller!")


# if __name__ == "__main__":
#     main()


from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from controller.registry import devices, sensors
import asyncio
# from controller.cloud.azure_client import connect
# from controller.cloud.azure_client import disconnect
from controller.services.tracking_service import tracking_loop
from controller.cloud.azure_client import AzureDeviceClient

app = FastAPI()
azure_client = AzureDeviceClient()

# enables CORS in the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or restrict later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ControlRequest(BaseModel):
    state: str

@app.on_event("startup")
async def startup():
    from controller.devices.led import LED
    from controller.devices.fan import Fan
    from controller.devices.aht20 import TemperatureSensor, HumiditySensor
    # from controller.devices.gps import LatitudeSensor, LongitudeSensor
    from controller.devices.gps import GPS
    from controller.devices.accelerometer import Accelerometer
    
    # devices["0"] = LED(12)
    # devices["1"] = Fan(16)

    sensors["0"] = TemperatureSensor()
    sensors["1"] = HumiditySensor()

    sensors["2"] = GPS()
    sensors["3"] = Accelerometer()

    await azure_client.connect()

    # launch async background task
    asyncio.create_task(tracking_loop(azure_client))

@app.get("/read/{sensor_id}")
def read_sensor(sensor_id: str):
    sensor = sensors.get(sensor_id)

    if not sensor:
        raise HTTPException(status_code=404, detail="Sensor not found")

    try:
        return {
            "sensor": sensor_id,
            "value": sensor.read_sensor(),
            "unit": sensor.UNIT
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/control/{actuator_id}")
def control_actuator(actuator_id: str, request: ControlRequest):
    actuator = devices.get(actuator_id)

    if not actuator:
        raise HTTPException(status_code=404, detail="Actuator not found")

    try:
        result = actuator.control_actuator(request.state)

        return {
            "actuator": actuator_id,
            "result": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.on_event("shutdown")
async def shutdown():
    await azure_client.disconnect()
    for device in devices.values():
        try:
            device.device.close()
        except:
            pass