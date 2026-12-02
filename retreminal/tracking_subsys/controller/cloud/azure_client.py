from azure.iot.device.aio import IoTHubDeviceClient
from azure.iot.device import Message
from dotenv import load_dotenv
import os
import json
import asyncio
from azure.iot.device import MethodResponse

load_dotenv()

class AzureDeviceClient:
    """IoT integrations with Azure IoT Hub."""
    
    def __init__(self):
        self.loop = None
        self.connection_string = os.getenv(
            "IOTHUB_DEVICE_CONNECTION_STRING"
        )

        if not self.connection_string:
            raise RuntimeError(
                "Missing IOTHUB_DEVICE_CONNECTION_STRING"
            )

        self.client = IoTHubDeviceClient.create_from_connection_string(
            self.connection_string
        )

        self.connected = False

    async def connect(self) -> None:
        await self.client.connect()

        self.connected = True

        self.loop = asyncio.get_running_loop()

        print("Connected to Azure IoT Hub")

        self.client.on_method_request_received = (
            self._handle_direct_method
        )

    async def disconnect(self) -> None:
        """Disconnects device from Azure IoT Hub."""

        await self.client.disconnect()

        self.connected = False

        print("Disconnected from Azure IoT Hub")

    async def send_reading(
        self,
        telemetry: dict
    ) -> None:
        """Send single telemetry payload."""

        if not self.connected:
            raise RuntimeError("Azure client not connected")

        message = Message(json.dumps(telemetry))

        await self.client.send_message(message)

    async def send_readings(
        self,
        telemetry_list: list[dict]
    ) -> None:
        """Send multiple telemetry payloads."""

        for telemetry in telemetry_list:
            await self.send_reading(telemetry)

    def _handle_direct_method(self, method_request):
        """
        Azure invokes this in a background thread.
        We must forward it safely to the FastAPI event loop.
        """

        if not self.loop:
            print("Event loop not initialized")
            return

        asyncio.run_coroutine_threadsafe(
            self._handle_direct_method_async(method_request),
            self.loop
        )

    async def _handle_direct_method_async(self, method_request):

        method_name = method_request.name

        print(f"Direct method received: {method_name}")

        try:

            # =========================================
            # is_online
            # =========================================
            if method_name == "is_online":

                response = MethodResponse.create_from_method_request(
                    method_request,
                    status=200,
                    payload={
                        "online": True
                    }
                )

                await self.client.send_method_response(response)

                return

            # =========================================
            # reboot
            # =========================================
            elif method_name == "reboot":

                response = MethodResponse.create_from_method_request(
                    method_request,
                    status=200,
                    payload={
                        "message": "Reboot command received"
                    }
                )

                await self.client.send_method_response(response)

                # future:
                # os.system("sudo reboot")

                return

            # =========================================
            # unknown method
            # =========================================
            else:

                response = MethodResponse.create_from_method_request(
                    method_request,
                    status=404,
                    payload={
                        "error": f"Unknown method: {method_name}"
                    }
                )

                await self.client.send_method_response(response)

        except Exception as e:

            print(f"Direct method error: {e}")

            try:
                error_response = MethodResponse.create_from_method_request(
                    method_request,
                    status=500,
                    payload={
                        "error": str(e)
                    }
                )

                await self.client.send_method_response(
                    error_response
                )

            except Exception as inner_error:
                print(
                    f"Failed sending error response: {inner_error}"
                )
            
# CONNECTION_STRING = os.getenv("IOTHUB_DEVICE_CONNECTION_STRING")

# client = IoTHubDeviceClient.create_from_connection_string(
#     CONNECTION_STRING
# )

# async def connect():
#     await client.connect()
#     print("Connected to Azure IoT Hub")

# async def disconnect():
#     await client.disconnect()
#     print("Disconnected from Azure IoT Hub")

