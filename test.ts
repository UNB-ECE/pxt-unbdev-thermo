// Compile-time and pure tests for the IR Thermo 3 extension. The MLX90632
// temperature read itself requires the physical sensor, so only the routing
// and unit conversion run in CI.

control.assert(UNBdevIRThermo3.portFor(UNBdevClick.Socket.A) == UNBdevBoard.Port.ClickA,
    "IR Thermo Click A route")
control.assert(UNBdevIRThermo3.portFor(UNBdevClick.Socket.B) == UNBdevBoard.Port.ClickB,
    "IR Thermo Click B route")
control.assert(UNBdevIRThermo3.convertTemperature(0,
    UNBdevIRThermo3.TemperatureUnit.Celsius) == 0, "IR Thermo Celsius")
control.assert(UNBdevIRThermo3.convertTemperature(0,
    UNBdevIRThermo3.TemperatureUnit.Fahrenheit) == 32, "IR Thermo freezing point")
control.assert(UNBdevIRThermo3.convertTemperature(100,
    UNBdevIRThermo3.TemperatureUnit.Fahrenheit) == 212, "IR Thermo boiling point")
control.assert(UNBdevIRThermo3.convertTemperature(-40,
    UNBdevIRThermo3.TemperatureUnit.Fahrenheit) == -40, "IR Thermo crossover")

// Compile the public API without performing hardware I/O.
if (false) {
    const irThermo = UNBdevIRThermo3.createIRThermo(UNBdevClick.Socket.A)
    const surface = irThermo.getObjectTemp(UNBdevIRThermo3.TemperatureUnit.Celsius)
    const ambient = irThermo.getAmbientTemp(UNBdevIRThermo3.TemperatureUnit.Fahrenheit)
    irThermo.setMeasurementMode(UNBdevIRThermo3.MeasurementMode.Continuous)
    const error = irThermo.getLastError()
    basic.showNumber(Math.round(surface + ambient))
    if (error == UNBdevIRThermo3.ErrorCode.None) basic.showIcon(IconNames.Yes)
}
