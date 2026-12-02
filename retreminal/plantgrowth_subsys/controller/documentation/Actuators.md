# Actuators documentation

### Fan
- **Datasheet**: (not really, couldn't find PDF): https://usa.banggood.com/LD3007MS-Orange-Pi-DC-Brushless-Fan-2pin-1_25mm-Spacing-Compatible-for-5Max-5Pro-5Plus-3B-Cooling-Fan-p-2022100.html?cur_warehouse=CN&ID=6287830

- **Driver**: Uses *OutputDevice* from *gpiozero*

Same fan as seen in class, 5V, required relay. Used for cooling

### Heating Coil
Implementation TBD, currently a placeholder OutputDevice.

### UV Lamp
Implementation TBD, currently a placeholder PWDLed and a LED, as seen in class.

### Water Pump
- **Datasheet**: https://www.mouser.com/pdfDocs/Product_Overview_DFRobot_FIT0800.pdf

- **Driver**: Uses *OutputDevice* from *gpiozero*

Requires relay. Has on and off.

Take care when using with Moisture Sensor, as apparently a running water pump causes interferences in sensor readings and results in exceptions.