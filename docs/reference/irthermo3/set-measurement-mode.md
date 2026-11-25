# Measurement mode

Choose the MLX90632 measurement mode.

```sig
irThermo.setMeasurementMode(UNBdevIRThermo3.MeasurementMode.Step)
```

## Parameters

* **mode**:
  * **sleep**: no measurements; a read wakes the sensor.
  * **step**: one measurement per read (the default after initialization).
  * **continuous**: the sensor measures continuously; a read waits for the
    next new sample.

## Usage notes

Most programs do not need this block. It is marked advanced because the
default step behavior gives one reading per request and leaves the sensor idle
between reads.

## Example

```blocks
let irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
irThermo.setMeasurementMode(UNBdevIRThermo3.MeasurementMode.Continuous)
basic.forever(function () {
    basic.showNumber(Math.round(irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)))
    basic.pause(250)
})
```

```package
unbdev-thermo=github:UNB-ECE/pxt-unbdev-thermo
```
