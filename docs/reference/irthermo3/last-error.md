# Last error

Read the last error reported by an IR Thermo 3 instance.

```sig
irThermo.getLastError()
```

## Returns

* **none**: the last operation succeeded.
* **not present**: the device did not answer, or its address register read as
  all zeroes/all ones.
* **timeout**: the EEPROM or a measurement did not become ready within 750 ms.
* **invalid data**: the calibration calculation produced an unusable
  intermediate value.

## Usage notes

Temperature reads return `NaN` on failure. Call this block after a `NaN` to
choose how the program recovers. A successful read clears the previous error.

## Example

```blocks
let irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
let surface = irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
if (isNaN(surface)) {
    basic.showString("E")
} else if (irThermo.getLastError() == UNBdevIRThermo3.ErrorCode.None) {
    basic.showNumber(Math.round(surface))
}
```

```package
unbdev-thermo=github:UNB-ECE/pxt-unbdev-thermo
```
