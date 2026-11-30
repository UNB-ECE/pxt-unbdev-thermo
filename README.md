# pxt-unbdev-thermo

Independently importable Microsoft MakeCode extension for the
MikroElektronika IR Thermo 3 Click (MIKROE-3121) on UNBdev.board. The Click
carries a Melexis MLX90632 non-contact infrared thermometer and fits Click A or
Click B.

This is a sensor extension, separate from the base
[`pxt-unbdev-board`](https://github.com/UNB-ECE/pxt-unbdev-board) extension. It
depends on the board extension for the routed controller transport and the
Click socket selection, so importing this extension also installs the board
package it declares.

## Import

Add `https://github.com/UNB-ECE/pxt-unbdev-thermo` in the MakeCode Extensions
dialog. The package declares:

```json
"unbdev-board": "github:unb-ece/pxt-unbdev-board#v0.3.0"
```

## Blocks

After import, the **UNBdev.board IR Thermo 3** category provides:

* **UNBdev.board IR Thermo 3 on Click A/B** — create an instance and its
  variable. The first temperature read initializes the sensor and loads its
  EEPROM calibration.
* **surface temperature in °C/°F** — the object temperature.
* **ambient temperature in °C/°F** — the sensor's own temperature.
* **measurement mode** (advanced) — sleep, step, or continuous.
* **last error** (advanced) — the instance's last `ErrorCode`.

A typical program:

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

## Hardware

* MikroElektronika IR Thermo 3 Click, `MIKROE-3121`
* Melexis MLX90632, default 7-bit address `0x3A` (`0x3B` is supported by the
  `IRThermo3` constructor for a board with the alternate strap)
* UNBdev.board Click A or Click B
* The controller firmware revision used for the routed I2C test; the shared
  transport is verified against firmware 2.17, while this sensor path remains
  pending physical verification

Set the Click board's voltage selection as documented for UNBdev.board before
inserting it.

## Context

The driver is a class whose calibration and previous-temperature state belong
to one Click socket. I2C goes through the shared `UNBdevBoard` routed transport,
not a direct micro:bit bus. Readings return `NaN` on failure; check the
advanced **last error** block for `NotPresent`, `Timeout`, or `InvalidData`.
The 750 ms timeout is a wall-clock check around the datasheet's 512 ms
measurement.

See [the IR Thermo 3 guide](docs/irthermo3.md) for units, modes, timing,
provenance, and the physical verification list.

## Provenance

The MLX90632 register map, calibration coefficients, and object-temperature
calculation follow the SparkFun MLX90632 Arduino library (MIT, Copyright (c)
2016 SparkFun Electronics), itself based on the Melexis MLX90632 datasheet and
the Apache-2.0 `melexis/mlx90632-library`. The browser-deployed Brilliant Labs
`core/IrThermo_3.ts` was consulted as a compatibility reference for the
register sequence and the b.Board protocol mapping. UNB-ECE changes are listed
in the guide: per-socket class state, routed I2C, °C/°F selection, explicit
error codes and `NaN`, wall-clock timeouts, and UNBdev.board naming.

## Verification status

The extension compiles and its pure routing/unit tests pass. Physical behavior
remains pending:

* initialization and EEPROM calibration on Click A and Click B;
* surface and ambient readings against a reference thermometer;
* step and continuous modes, data-ready polling, and timeouts;
* a missing Click board and a board in the wrong socket;
* a base-board-only program with no Click module;
* the Click voltage selection and controller firmware revision.

Treat the examples as API documentation, not a hardware validation claim.
