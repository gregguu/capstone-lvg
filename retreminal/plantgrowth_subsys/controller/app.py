import os
import asyncio
import random
import logging
import json
from fastapi import FastAPI
import model
from sensors.aht20 import AHT20Sensor, TemperatureSensor, HumiditySensor
from actuators.fan import Fan
from actuators.heating_coil import HeatingCoil
from sensors.moisture_sensor import MoistureSensor, ADC_Device
from actuators.uv_lamp import UvLamp
from actuators.water_pump import Pump
from gpiozero import PWMLED, OutputDevice
from pydantic import BaseModel
from grove.adc import ADC
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import asyncio
from dotenv import load_dotenv
import seeed_python_rpi.core as rt
from actuators.reterminal_leds import Reterminal_LED_USR, Reterminal_LED_STA_RED, Reterminal_LED_STA_GREEN

from azure.iot.device.aio import IoTHubDeviceClient
from azure.iot.device import Message, MethodResponse

class StateModel(BaseModel):
    state: str

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

telemetry_interval = 30

# DEVICES GLOBALS
aht20_device = None
fan_device = None
coil_device = None
moisture_sensor_device = None
uv_lamp_device = None
water_pump_device = None

# DEVICE DRIVERS GLOBALS
temp_sensor = None
fan = None
heating_coil = None
moisture_sensor = None
uv_lamp = None
water_pump = None

led_usr = Reterminal_LED_USR(rt)
led_sta_red = Reterminal_LED_STA_RED(rt)
led_sta_green = Reterminal_LED_STA_GREEN(rt)

# CONFIG GLOBALS
startHour = 0
endHour = 0
maxTemp = 0
minTemp = 0
maxMoisture = 0
minMoisture = 0
MANUAL_OVERRIDE = True

# CONSTANTS
moistureDry = 650
moistureWet = 370

# CURRENT VALUES GLOBALS
pump_on = False
fan_on = False
coil_on = False
lamp_on = False
current_temperature = -1
current_moisture_percent = -1

# ERRORS GLOBALS
SENSOR_TEMPERATURE_CODE = 1
SENSOR_MOISTURE_CODE = 2

ACTUATOR_FAN_CODE = 1
ACTUATOR_COIL_CODE = 2
ACTUATOR_LAMP_CODE = 3
ACTUATOR_PUMP_CODE = 4

errors_sensors = set()
errors_actuators = set()

def placeholer():
    return

shutdown = placeholer

def init_devices():
    global aht20_device
    global fan_device
    global coil_device
    global moisture_sensor_device
    global uv_lamp_device
    global water_pump_device

    global temp_sensor
    global fan
    global heating_coil
    global moisture_sensor
    global uv_lamp
    global water_pump

    global startHour
    global endHour
    global maxTemp
    global minTemp
    global maxMoisture
    global minMoisture

    global pump_on
    global fan_on
    global coil_on
    global lamp_on
    global current_temperature
    global current_moisture_percent

    global errors_sensors
    global errors_actuators
    
    errors = []

    errors_sensors = set()
    errors_actuators = set()

    try:
        aht20_device = None
        aht20_device = AHT20Sensor(bus=4)
        temp_sensor = TemperatureSensor(aht20_device)
        temp_sensor.read_sensor()
    except:
        temp_sensor = None
        errors_sensors.add(SENSOR_TEMPERATURE_CODE)
        errors.append("Temperature Sensor")

    try:
        if fan_device is not None:
            fan_device.close()
        fan_device = None
        fan_device = OutputDevice(16)
        fan = Fan(fan_device)
        fan.control_actuator("0")
    except:
        fan = None
        errors_actuators.add(ACTUATOR_FAN_CODE)
        errors.append("Fan")

    try:
        if coil_device is not None:
            coil_device.close()
        coil_device = None
        coil_device = OutputDevice(18)
        heating_coil = HeatingCoil(coil_device)
        heating_coil.control_actuator("0")
    except:
        heating_coil = None
        errors_actuators.add(ACTUATOR_COIL_CODE)
        errors.append("Heating Coil")

    try:
        moisture_sensor_device = None
        moisture_sensor_device = ADC_Device(0)
        moisture_sensor = MoistureSensor(moisture_sensor_device)
        moisture_sensor.read_sensor()
    except:
        moisture_sensor = None
        errors_sensors.add(SENSOR_MOISTURE_CODE)
        errors.append("Moisture Sensor")

    try:
        if uv_lamp_device is not None:
            uv_lamp_device.close()
        uv_lamp_device = None
        uv_lamp_device = PWMLED(12)
        uv_lamp = UvLamp(uv_lamp_device)
        uv_lamp.control_actuator("0")
    except:
        uv_lamp = None
        errors_actuators.add(ACTUATOR_LAMP_CODE)
        errors.append("UV Lamp")

    try:
        if water_pump_device is not None:
            water_pump_device.close()
        water_pump_device = None
        water_pump_device = OutputDevice(24)
        water_pump = Pump(water_pump_device)
        water_pump.control_actuator("0")
    except:
        water_pump = None
        errors_actuators.add(ACTUATOR_PUMP_CODE)
        errors.append("Water Pump")

    startHour = 0
    endHour = 0
    maxTemp = 0
    minTemp = 0
    maxMoisture = 0
    minMoisture = 0

    pump_on = False
    fan_on = False
    coil_on = False
    lamp_on = False
    current_temperature = -1
    current_moisture_percent = -1

    if len(errors) > 0:
        msg = "The current devices weren't successfully initialized: "

        msg = msg + " ".join(errors)

        print(msg)

    return errors

def reboot():
    result = init_devices()

    print(result)

    status = 200

    payload = {
        "details": "Devices initialized successfully"
        }

    if len(result) > 0:
        status = 500
        payload = {
            "details": result
        }
    
    return (status, payload)

def control_actuator(payload):
    global fan
    global heating_coil
    global uv_lamp
    global water_pump

    global pump_on
    global fan_on
    global coil_on
    global lamp_on
    global MANUAL_OVERRIDE

    try:
        match payload["action"]:
            case "FAN":
                fan.control_actuator(payload["value"])
                fan_on = payload["value"] == "1"
            case "HEATING_COIL":
                heating_coil.control_actuator(payload["value"])
                coil_on = payload["value"] == "1"
            case "UV_LAMP":
                uv_lamp.control_actuator(payload["value"])
                lamp_on = payload["value"] == "1"
            case "WATER_PUMP":
                water_pump.control_actuator(payload["value"])
                pump_on = payload["value"] == "1"
            case _:
                return (400, {"details": "Device " + str(payload["action"]) + " not found"})

        MANUAL_OVERRIDE = True
        
        return (200, {"details": "Device " + str(payload["action"]) + " updated"})
    except:
        return (400, {"details": "Invalid payload"})

def config(payload):
    global startHour
    global endHour
    global maxTemp
    global minTemp
    global maxMoisture
    global minMoisture
    global MANUAL_OVERRIDE

    try:
        if payload["startHour"] is None or payload["endHour"] is None or payload["maxTemp"] is None or payload["minTemp"] is None or payload["maxMoisture"] is None or payload["minMoisture"] is None or payload["manualOverride"] is None:
            raise Error()
            
        startHour = payload["startHour"]
        endHour = payload["endHour"]
        maxTemp = payload["maxTemp"]
        minTemp = payload["minTemp"]
        maxMoisture = payload["maxMoisture"]
        minMoisture = payload["minMoisture"]
        MANUAL_OVERRIDE = payload["manualOverride"]
    
        return (200, {"details": "Config updated"})
    except:
        return (400, {"details": "Invalid payload"})

def get_config():
    global startHour
    global endHour
    global maxTemp
    global minTemp
    global maxMoisture
    global minMoisture

    payload = {
        "startHour": startHour,
        "endHour": endHour,
        "maxTemp": maxTemp,
        "minTemp": minTemp,
        "maxMoisture": maxMoisture,
        "minMoisture": minMoisture
    }

    return (200, payload)

def switch_telemetry_mode(payload):
    global telemetry_interval

    try:
        match payload["mode"]:
            case "normal":
                telemetry_interval = 30
            case "fast":
                telemetry_interval = 5
            case "turbo":
                telemetry_interval = 1
            case _:
                return (400, {"details": "Telemetry mode " + str(payload["mode"]) + " not found"})
        
        return (200, {"details": "Telemetry mode updated to " + str(payload["mode"])})
    except:
        return (400, {"details": "Invalid payload"})

def create_telemetry(telemetry_msg):
    msg = Message(json.dumps(telemetry_msg))
    msg.content_encoding = "utf-8"
    msg.content_type = "application/json"
    return msg

async def send_telemetry_all(device_client, telemetry_msg):
    msg = create_telemetry(telemetry_msg)
    await device_client.send_message(msg)
    print("Sent message")
    print(msg)

async def main():
    conn_str = os.getenv("IOTHUB_DEVICE_CONNECTION_STRING")
    print("Connecting using Connection String " + conn_str)
    device_client = IoTHubDeviceClient.create_from_connection_string(
        conn_str, product_info=""
    )

    await device_client.connect()

    print("Initializing devices...")

    init_devices()

    print("Devices initialized")
    
    async def method_call_handler(method_request):
        status = 400
        payload = { 
            "details": "method name unknown" 
            }
        
        match method_request.name:
            case "is_online":
                payload = None
                status = 200
                print("Is online request sent")
            case "reboot":
                (status, payload) = reboot()
            case "control_actuator":
                (status, payload) = control_actuator(method_request.payload)
                if status == 200:
                    telemetry_msg = {
                        "deviceId": "plant-growth-device",
                        "fanOn": fan_on,
                        "pumpOn": pump_on,
                        "coilOn": coil_on,
                        "lampOn": lamp_on,
                        "temperature": current_temperature,
                        "moisturePercent": current_moisture_percent
                    }
                    await send_telemetry_all(device_client, telemetry_msg)
            case "config":
                (status, payload) = config(method_request.payload)
            case "getConfig":
                (status, payload) = get_config()
            case "switchTelemetryMode":
                (status, payload) = switch_telemetry_mode(method_request.payload)
            case _:
                print("Invalid Method called: " + method_request.name)

        await device_client.send_method_response(MethodResponse.create_from_method_request(method_request, status, payload))

    device_client.on_method_request_received = method_call_handler

    async def main_loop():
        global temp_sensor
        global fan
        global heating_coil
        global moisture_sensor
        global uv_lamp
        global water_pump

        global startHour
        global endHour
        global maxTemp
        global minTemp
        global maxMoisture
        global minMoisture

        global pump_on
        global fan_on
        global coil_on
        global lamp_on
        global current_temperature
        global current_moisture_percent

        global errors_sensors
        global errors_actuators

        global MANUAL_OVERRIDE

        while True:
            try:
                curr_fan_on = fan_on
                curr_coil_on = coil_on
                curr_pump_on = pump_on
                
                
                if not MANUAL_OVERRIDE:
                    # Lamp Control

                    try:
                        if lamp_on:
                            uv_lamp.control_actuator("1")
                        else:
                            uv_lamp.control_actuator("0")
                    except:
                        errors_actuators.add(ACTUATOR_LAMP_CODE)
                        print("LAMP NOT FOUND")
                        

                    # Temperature Control

                    try:
                        if fan_on:
                            fan.control_actuator("1")
                            fan_on = False
                        else:
                            fan.control_actuator("0")
                    except:
                        errors_actuators.add(ACTUATOR_FAN_CODE)
                        print("FAN NOT FOUND")

                    try:
                        if coil_on:
                            heating_coil.control_actuator("1")
                            coil_on = False
                        else:
                            heating_coil.control_actuator("0")
                    except:
                        errors_actuators.add(ACTUATOR_COIL_CODE)
                        print("HEATING COIL NOT FOUND")

                    # Ground Moisture Control

                    try:
                        if pump_on:
                            water_pump.control_actuator("1")
                            pump_on = False
                        else:
                            water_pump.control_actuator("0")
                    except:
                        errors_actuators.add(ACTUATOR_PUMP_CODE)
                        print("WATER PUMP NOT FOUND")

                # Sensor Readings


                if not MANUAL_OVERRIDE:
                    current_time = int(datetime.now().strftime("%H%M"))

                    if endHour > startHour and current_time >= startHour and current_time < endHour:
                        lamp_on = True
                    else:
                        lamp_on = False

                if (not curr_pump_on) and (not curr_fan_on) and (not curr_coil_on):
                    # Temperature Sensor Reading
                    try:
                        current_temperature = temp_sensor.read_sensor()

                        if maxTemp > minTemp:
                            if current_temperature > maxTemp:
                                fan_on = True
                                coil_on = False
                            elif current_temperature < minTemp:
                                fan_on = False
                                coil_on = True
                            else:
                                fan_on = False
                                coil_on = False
                    except:
                        errors_sensors.add(SENSOR_TEMPERATURE_CODE)
                        print("TEMPERATURE SENSOR NOT FOUND")

                    # Moisture Sensor Reading
                    try:
                        current_moisture_percent = 100 - (((moisture_sensor.read_sensor() - moistureWet) / (moistureDry - moistureWet)) * 100)

                        if maxMoisture > minMoisture:
                            if current_moisture_percent < minMoisture:
                                pump_on = True
                            elif current_moisture_percent > maxMoisture:
                                pump_on = False
                    except:
                        errors_sensors.add(SENSOR_MOISTURE_CODE)
                        print("MOISTURE SENSOR NOT FOUND")
            except Exception as e:
                print("ERROR: " + str(e))

            await asyncio.sleep(1)

    asyncio.create_task(main_loop())

    async def report_errors():
        global errors_sensors
        global errors_actuators

        global led_usr
        global led_sta_red
        global led_sta_green

        while True:
            led_usr.control_actuator("0")
            led_sta_red.control_actuator("0")
            led_sta_green.control_actuator("0")
            if len(errors_sensors) > 0:
                for error in errors_sensors:
                    led_sta_green.control_actuator("1")
                    for i in range(error):
                        led_usr.control_actuator("1")
                        await asyncio.sleep(0.5)
                        led_usr.control_actuator("0")
                        await asyncio.sleep(0.5)
                    led_sta_green.control_actuator("0")
                    await asyncio.sleep(2)

            if len(errors_actuators) > 0:
                for error in errors_actuators:
                    led_sta_red.control_actuator("1")
                    for i in range(error):
                        led_usr.control_actuator("1")
                        await asyncio.sleep(0.5)
                        led_usr.control_actuator("0")
                        await asyncio.sleep(0.5)
                    led_sta_red.control_actuator("0")
                    await asyncio.sleep(2)

            await asyncio.sleep(3)

    asyncio.create_task(report_errors())

    async def send_telemetry():
        print("Sending telemetry")
        global pump_on
        global fan_on
        global coil_on
        global lamp_on
        global current_temperature
        global current_moisture_percent

        while True:
            telemetry_msg = {
                "deviceId": "plant-growth-device",
                "fanOn": fan_on,
                "pumpOn": pump_on,
                "coilOn": coil_on,
                "lampOn": lamp_on,
                "temperature": current_temperature,
                "moisturePercent": current_moisture_percent
            }
            await send_telemetry_all(device_client, telemetry_msg)
            await asyncio.sleep(telemetry_interval)

    send_telemetry_task = asyncio.ensure_future(send_telemetry())

    def quit():
        print("Shutting down...")
        send_telemetry_task.cancel()
        asyncio.run(device_client.shutdown())

    global shutdown
    shutdown = quit

@app.on_event("startup")
async def on_startup():
    await main()

@app.on_event("shutdown")
async def on_shutdown():
    global led_usr
    global led_sta_red
    global led_sta_green

    led_usr.control_actuator("0")
    led_sta_red.control_actuator("0")
    led_sta_green.control_actuator("0")

    shutdown()

@app.get("/")
async def root():
    return {"message": "Hello World"}

@app.get("/read/{sensor_id}")
async def get_sensor(sensor_id):
    if sensor_id == "0":
        try:
            temperature = temp_sensor.read_sensor()
        except:
            temperature = -1
        return {"temperature": str(temperature) + temp_sensor.UNIT}
    elif sensor_id == "1":
        try:
            moisture = moisture_sensor.read_sensor()
        except:
            moisture = -1
        return {"moisture": str(moisture) + moisture_sensor.UNIT}
    else:
        return {"error": "Incorrect ID"}

@app.post("/control/{actuator_id}")
async def post_control(state_model: StateModel, actuator_id):
    if actuator_id == "0":
        heating_coil.control_actuator(state_model.state)
    elif actuator_id == "1":
        fan.control_actuator(state_model.state)
    elif actuator_id == "2":
        uv_lamp.control_actuator(state_model.state)
    elif actuator_id == "3":
        water_pump.control_actuator(state_model.state)
    else:
        return {"error": "Incorrect ID"}