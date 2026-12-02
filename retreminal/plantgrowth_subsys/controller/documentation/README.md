# Plant Growth Subsystem Documentation

## 1. Wiring

Everything is straightforward, AHT20 sensor needs the same bus setup as in Assignment 1, Fan and Pump are for the relay connections.
![Wiring top side](grove-base-hat-raspberry-pi-3.png)  

For relays, the device ground connects to one of the ground sockets (blue), and red is connected though the relay.
![Wiring bottom side](grove-base-hat-raspberry-pi-1.png)


## 2. Error Codes:

Green STA: Sensors
Red STA: Actuators

USR: Number of blinks is Device ID

### Sensors:
1. Temperature
2. Moisture

### Actuators:
1. Fan
2. Heating Coil
3. UV Lamp
4. Water Pump

## 3. Fastapi details

Run using ``` fastapi run ```

## Endpoints: 

### ``` /read/{sensor_id} ```  
**Sensor IDs**
#### 0 = temperature sensor  
output:  
```
{
    temperature: "x°C"
}
```  

#### 1 = moisture sensor  
output:  
```
{ 
    moisture: "x %"
}
```

### ``` /control/{actuator_id} ```
payload:  
```
{
    state: "0" for off or "1" for on
}
```  
**actuator IDs**  
0 = heating coil  
1 = fan  
2 = uv lamp  
3 = water pump

### ``` /config/{config_id} ```
payload:  
```
{
    configNum1: number,
    configNum2: number
}
```  
**Config IDs**
0 = UV lamp hours, num1 is start hour, num2 is end hour  
1 = Temperature, num1 is max temperature, num2 is min temperature
2 = Moisture, num1 is max moisture, num2 is min moisture

When configured, actuators will be automatically activated to keep the sensor reading withing provided ranges

## 4. Azure IOT details

Run using ``` sudo .venv/bin/python azure_iot.py ```  

### ``` is_online ```  
payload = ``` None ```  
output = ``` None ```  

### ``` reboot ```  
payload = ``` None ```  
output =  
```
{  
    details: "Devices initialized successfully" or list of devices that weren't initialized correctly  
}  
```  

Reboots all devices  

### ``` control_actuator ```  
payload =  
```
{
    action: "FAN", "HEATING_COIL", "UV_LAMP" or "WATER_PUMP",
    value: "1" for on or "0" for off
}
```  
output =  
```
{
    details: "Device x updated", "Device x not found" if wrong action" or "Invalid payload" for payload not matching
}
```  

### `` config ``  
payload =  
```
{
    startHour: number,
    endHour: number,
    maxTemp: number,
    minTemp: number,
    maxMoisture: number,
    minMoisture: number,
    manualOverride: boolean // true for disabling the automatic actuator switching
}
```  
output =  
```
{
    details: "Config updated" or "Invalid payload"
}
```  

### Telemetry sent
```
{
    moisturePercent: number;
	temperature: number;

	coilOn: boolean;
	fanOn: boolean;
	lampOn: boolean;
	pumpOn: boolean;
}
```