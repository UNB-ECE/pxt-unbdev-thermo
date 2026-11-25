# Create an IR Thermo 3

Create an MLX90632 object-temperature sensor on a UNBdev.board Click socket.

```sig
UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
```

## Parameters

* **socket**: The Click socket the IR Thermo 3 is inserted into, **A** or **B**.

## Usage notes

The block creates a variable that holds the sensor. The first temperature read
initializes the MLX90632 and loads its EEPROM calibration data, so there is no
separate setup block. The default I2C address is `0x3A`; use the
`IRThermo3` constructor from TypeScript for a board with the `0x3B` strap.

## Example

IR Thermo 3 behavior remains pending physical validation against the identified
board and controller firmware. This example describes the implemented API.

```blocks
let irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
basic.forever(function () {
    basic.showNumber(irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius))
    basic.pause(1000)
})
```

```package
unbdev-thermo=github:UNB-ECE/pxt-unbdev-thermo
```
