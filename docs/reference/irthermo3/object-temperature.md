# Object temperature

Read the surface temperature of the object in front of the IR Thermo 3.

```sig
irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
```

## Parameters

* **unit**: **°C** or **°F**.

## Returns

* A number: the object/surface temperature in the selected unit, or `NaN` when
  the read failed. Check `last error` after a `NaN`.

## Usage notes

The first call initializes the sensor and loads its calibration data. In step
mode each call starts one measurement; in continuous mode it waits for the
next sample. The read can take up to the MLX90632 measurement time plus the
routed I2C transfer.

## Example

IR Thermo 3 behavior remains pending physical validation against the identified
board and controller firmware. This example describes the implemented API.

```blocks
let irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.B)
basic.forever(function () {
    let surface = irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
    if (isNaN(surface)) {
        basic.showString("ERR")
    } else {
        basic.showNumber(Math.round(surface))
    }
    basic.pause(1000)
})
```

```package
unbdev-thermo=github:UNB-ECE/pxt-unbdev-thermo
```
