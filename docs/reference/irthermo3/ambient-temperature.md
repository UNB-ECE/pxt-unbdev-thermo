# Ambient temperature

Read the MLX90632's own (ambient/sensor) temperature.

```sig
irThermo.getAmbientTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
```

## Parameters

* **unit**: **°C** or **°F**.

## Returns

* A number: the sensor's ambient temperature in the selected unit, or `NaN`
  when the read failed. Check `last error` after a `NaN`.

## Usage notes

The first call initializes the sensor. The ambient reading is a separate
measurement request; it does not reuse the object-temperature result.

## Example

IR Thermo 3 behavior remains pending physical validation against the identified
board and controller firmware. This example describes the implemented API.

```blocks
let irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
basic.forever(function () {
    basic.showNumber(Math.round(irThermo.getAmbientTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)))
    basic.pause(1000)
})
```

```package
unbdev-thermo=github:UNB-ECE/pxt-unbdev-thermo
```
