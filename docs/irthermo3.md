# IR Thermo 3 Click

The IR Thermo 3 Click (MikroElektronika `MIKROE-3121`) carries a Melexis
MLX90632 non-contact infrared thermometer. It plugs into either mikroBUS
socket on UNBdev.board, **Click A** or **Click B**, and measures the surface
temperature of an object without touching it.

The module talks to the MLX90632 through the UNBdev.board controller's routed
I2C implementation. It does not assume the micro:bit is connected directly to
the Click socket. Importing the extension does not affect a program that does
not use the IR Thermo 3 blocks.

## Connect the module

1. Power UNBdev.board from its approved supply.
2. Set the Click board's voltage selection to the position documented for
   UNBdev.board before inserting it.
3. Insert the IR Thermo 3 Click into **Click A** or **Click B**.
4. Keep the sensor's field of view clear; the MLX90632 measures the average
   temperature of the surface in front of it, not the air.

The default 7-bit I2C address is `0x3A`. A board with the alternate address
strap uses `0x3B`; create the instance with
`new UNBdevIRThermo3.IRThermo3(socket, 0x3B)` from TypeScript.

## Blocks

Open the **UNBdev.board IR Thermo 3** category and place the create block:

* **UNBdev.board IR Thermo 3 on Click A/B** — creates an instance and its
  variable. The first temperature read initializes the sensor and loads its
  calibration data.
* **surface temperature in °C/°F** — the object temperature.
* **ambient temperature in °C/°F** — the sensor's own temperature.
* **measurement mode** (advanced) — sleep, step, or continuous.
* **last error** (advanced) — the instance's last `ErrorCode`.

A typical program reads both temperatures every second:

```blocks
let irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
basic.forever(function () {
    basic.showNumber(irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius))
    basic.pause(1000)
})
```

The same program in TypeScript:

```typescript
const irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
basic.forever(function () {
    const surface = irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
    const ambient = irThermo.getAmbientTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
    if (isNaN(surface)) {
        basic.showString("ERR")
    } else {
        basic.showNumber(Math.round(surface))
    }
    basic.pause(1000)
})
```

## Measurement modes

The MLX90632 has three modes:

| Mode | Behavior |
|---|---|
| Sleep (`1`) | No measurements. The instance wakes the sensor for each requested reading. |
| Step (`2`) | One measurement per requested reading. This is the default after initialization. |
| Continuous (`3`) | The sensor measures continuously; a read waits for the next new sample. |

`setMeasurementMode` changes the mode. The block is advanced because a normal
program does not need to choose; the first read puts the sensor in step mode.

## Units and results

`TemperatureUnit.Celsius` returns degrees Celsius and
`TemperatureUnit.Fahrenheit` returns degrees Fahrenheit. The conversion is a
plain `C × 9/5 + 32`; it is also available as `convertTemperature` for tests.

A failed read returns `NaN`, not `0`, so a real 0 °C reading is not confused
with a missing sensor. Check `getLastError()` after a `NaN`:

| Error | Meaning |
|---|---|
| `None` | The last operation succeeded. |
| `NotPresent` | The device did not answer, or the address register read as all zeroes/all ones. |
| `Timeout` | The EEPROM or a measurement did not become ready within 750 ms. |
| `InvalidData` | The calibration calculation produced an unusable intermediate value. |

The module never prints `E`/`F` on the LED display. Error reporting belongs to
the program, which can show a message, retry, or stop.

## Timing

* Initialization reads the EEPROM calibration block; this takes about a
  second because each routed I2C read has its own controller delay.
* One object measurement takes up to the datasheet's 512 ms plus the routed
  I2C read time.
* The module times out after 750 ms of waiting for either the EEPROM or a new
  sample. The timeout is a wall-clock check, not a loop count.

## I2C routing and provenance

The low-level reads and writes use the shared `UNBdevBoard` transport
(`i2cWriteNumber`, `i2cWriteBuffer`, and `i2cReadNoMemoryAddress`) with
`Board.Integrated` and the port selected by `UNBdevClick.portFor`. The module
does not call `pins.i2cReadBuffer` against the micro:bit directly. The shared
controller transport has been physically verified against UNBdev.board
controller firmware 2.17; the IR Thermo 3 I2C sequence on top of it remains
pending.

The register map, calibration coefficients, and object-temperature
calculation follow the SparkFun MLX90632 Arduino library (MIT, Copyright
(c) 2016 SparkFun Electronics) and the Melexis MLX90632 datasheet. The
browser-deployed Brilliant Labs `core/IrThermo_3.ts` was used as a
compatibility reference for the register sequence and the b.Board protocol
mapping. UNB-ECE changes are:

* a class whose calibration and previous-temperature state belong to one Click
  socket instead of global arrays indexed by a b.Board click number;
* routed I2C through `UNBdevBoard` with the UNBdev.board port selection;
* Celsius/Fahrenheit selection for both object and ambient temperatures;
* explicit `ErrorCode` values and `NaN` results instead of LED messages and
  `0.0` on failure;
* wall-clock timeouts instead of a loop count;
* block, namespace, documentation, and test names that use UNBdev.board
  terminology.

The provenance is summarized above.

## Verification status

The block and TypeScript APIs compile against the pinned micro:bit MakeCode
target, and the pure routing/unit tests run in `pxt test`. Physical behavior
remains **pending** and must be recorded before this module is described as a
supported sensor:

* MLX90632 initialization and EEPROM calibration on Click A and Click B;
* surface and ambient readings against a reference thermometer at cold,
  room, and warm targets;
* continuous and step modes, data-ready polling, and timeout behavior;
* a missing Click board and a board in the wrong socket;
* the base-board-only program with no Click module attached;
* the Click voltage selection and the controller firmware revision used.

Until that record exists, treat the examples as API documentation, not a
hardware validation claim.
