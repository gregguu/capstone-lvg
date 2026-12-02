import seeed_python_rpi.core as rt
from model import Actuator
from time import sleep

class Reterminal_LED_USR(Actuator):
    device: rt

    def control_actuator(self, state: str) -> str:
        if state == "0":
            self.device.usr_led = False
        elif state == "1":
            self.device.usr_led = True


class Reterminal_LED_STA_RED(Actuator):
    device: rt

    def control_actuator(self, state: str) -> str:
        if state == "0":
            self.device.sta_led_red = False
        elif state == "1":
            self.device.sta_led_red = True

class Reterminal_LED_STA_GREEN(Actuator):
    device: rt

    def control_actuator(self, state: str) -> str:
        if state == "0":
            self.device.sta_led_green = False
        elif state == "1":
            self.device.sta_led_green = True

if __name__ == "__main__":
    device = rt
    led_usr = Reterminal_LED(device)
    led_sta_red = Reterminal_LED_STA_RED(device)
    led_sta_green = Reterminal_LED_STA_GREEN(device)

    led_usr.control_actuator("0")
    led_sta_red.control_actuator("0")
    led_sta_green.control_actuator("0")

    print("USR LED ON")
    led.control_actuator("1")

    sleep(1)

    print("STA RED LED ON")
    led_sta_red.control_actuator("1")
    led.control_actuator("0")

    sleep(1)

    print("STA GREEN LED ON")
    led_sta_green.control_actuator("1")
    led_sta_red.control_actuator("0")