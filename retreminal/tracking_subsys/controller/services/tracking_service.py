import asyncio
import time

from controller.registry import sensors
from controller.cloud.azure_client import AzureDeviceClient
from datetime import datetime, timezone

async def tracking_loop(
    azure_client: AzureDeviceClient
):
    print(azure_client)
    while True:
        try:
            temp = sensors["0"].read_sensor()
            humi = sensors["1"].read_sensor()
            gps = sensors["2"].read_sensor()
            accel = sensors["3"].read_sensor()

            payload = {
                "deviceId": "tracking-device",
                "gps": gps,
                "accelerometer": accel,
                "environment": {
                    "temperature": temp,
                    "humidity": humi,
                },
                "timestamp": datetime.now(timezone.utc).isoformat()
            }

            await azure_client.send_reading(payload)

            print("Telemetry sent")

        except Exception as e:
            print(f"Tracking loop error: {e}")

        await asyncio.sleep(2)