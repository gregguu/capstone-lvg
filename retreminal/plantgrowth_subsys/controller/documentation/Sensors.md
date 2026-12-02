# Sensors documentation

### AHT20 Humidity/Temperature sensor
- **Datasheet**: https://files.seeedstudio.com/wiki/Grove-AHT20_I2C_Industrial_Grade_Temperature_and_Humidity_Sensor/AHT20-datasheet-2020-4-16.pdf  

- **Driver**: Custom due to the original one not using the proper bus methods, see 
**aht20.py** for more information. Relies on *Bus* from *grove.i2c*

- **Output**: Temperature, in Celsius

### Grove Capacitive Moisture Sensor, Corrosion Resistant
- **Datasheet**: https://files.seeedstudio.com/wiki/Grove-Capacitive_Moisture_Sensor_Corrosion_Resistant/res/soil_sensor.pdf

- **Driver**: Due to being an analog device, uses *ADC* from *grove.adc*. Check **moisture_sensor.py** for recommended implementation

- **Output**: A number from ~620 in room condition to ~370 when dipped in water. The higher the moisture, the lower the value. It's recommended to run the sensor and determine the values yourself.