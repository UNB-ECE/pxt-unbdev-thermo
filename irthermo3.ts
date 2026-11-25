/**
 * MLX90632 non-contact temperature sensor on an UNBdev.board Click socket.
 *
 * The MLX90632 is the sensor on the MikroElektronika IR Thermo 3 Click
 * (MIKROE-3121). This module keeps the register map, calibration
 * coefficients, and object-temperature calculation of the SparkFun MLX90632
 * port that the b.Board editor exposes, but drives it through the shared
 * UNBdev.board Click routing layer instead of a direct micro:bit I2C bus.
 *
 * Physical behavior, including the Click voltage selection and the firmware
 * revision that routes I2C, remains pending verification against the board.
 * See docs/irthermo3.md for the acceptance gate.
 */
//% color=#9E4894 icon="\uf2c9" block="UNBdev.board IR Thermo 3"
//% weight=380
namespace UNBdevIRThermo3 {
    /** Unit used by the temperature readings. */
    export enum TemperatureUnit {
        //% block="°C"
        Celsius,
        //% block="°F"
        Fahrenheit
    }

    /** MLX90632 measurement mode. */
    export enum MeasurementMode {
        //% block="sleep"
        Sleep = 1,
        //% block="step"
        Step = 2,
        //% block="continuous"
        Continuous = 3
    }

    /** Last failure reported by an IR Thermo 3 instance. */
    export enum ErrorCode {
        //% block="none"
        None = 0,
        //% block="not present"
        NotPresent = 1,
        //% block="timeout"
        Timeout = 2,
        //% block="invalid data"
        InvalidData = 3
    }

    // The MikroElektronika IR Thermo 3 Click ties the MLX90632 to 0x3A. The
    // SparkFun breakout also supports 0x3B, which the constructor accepts for
    // a board that changes the address selection.
    const DEFAULT_ADDRESS = 0x3a

    // EEPROM and control registers, from the MLX90632 datasheet.
    const EE_P_R = 0x240c
    const EE_P_G = 0x240e
    const EE_P_T = 0x2410
    const EE_P_O = 0x2412
    const EE_Ea = 0x2424
    const EE_Eb = 0x2426
    const EE_Fa = 0x2428
    const EE_Fb = 0x242a
    const EE_Ga = 0x242c
    const EE_Gb = 0x242e
    const EE_Ka = 0x242f
    const EE_Ha = 0x2481
    const EE_Hb = 0x2482
    const EE_I2C_ADDRESS = 0x24d5
    const REG_CONTROL = 0x3001
    const REG_STATUS = 0x3fff

    // User RAM, written by each measurement.
    const RAM_4 = 0x4003
    const RAM_5 = 0x4004
    const RAM_6 = 0x4005
    const RAM_7 = 0x4006
    const RAM_8 = 0x4007
    const RAM_9 = 0x4008

    // REG_STATUS bits.
    const BIT_EEPROM_BUSY = 9
    const BIT_CYCLE_POS = 2
    const BIT_NEW_DATA = 0

    // REG_CONTROL bits.
    const BIT_SOC = 3
    const BIT_MODE = 1

    // The longest measurement in the datasheet is 512 ms; leave headroom for
    // two status reads before declaring a timeout.
    const MAX_WAIT_MS = 750

    let defaultAddress = DEFAULT_ADDRESS

    /** Map a Click socket to the routed controller port. */
    //% blockHidden=true
    export function portFor(socket: UNBdevClick.Socket): UNBdevBoard.Port {
        return socket == UNBdevClick.Socket.B ? UNBdevBoard.Port.ClickB : UNBdevBoard.Port.ClickA
    }

    /**
     * One MLX90632 on a selected UNBdev.board Click socket.
     *
     * Create it with `createIRThermo`; the first temperature read initializes
     * the sensor and loads its calibration data, so no separate setup block is
     * required.
     */
    export class IRThermo3 {
        private port: UNBdevBoard.Port
        private address: number
        private initialized = false
        private error = ErrorCode.None
        private requestedMode = MeasurementMode.Step

        // Calibration coefficients, scaled as the datasheet defines them.
        private P_R = 0
        private P_G = 0
        private P_T = 0
        private P_O = 0
        private Ea = 0
        private Eb = 0
        private Fa = 0
        private Fb = 0
        private Ga = 0
        private Gb = 0
        private Ka = 0
        private Ha = 0
        private Hb = 0

        // The object calculation carries the previous result between
        // iterations; these are per instance so two Click sockets do not
        // share calibration state.
        private TOdut = 25
        private TO0 = 25
        private TA0 = 25

        constructor(socket: UNBdevClick.Socket, address: number = defaultAddress) {
            this.port = portFor(socket)
            this.address = address
        }

        /** The last error reported by this instance. */
        //% blockId=unbdev_irthermo_last_error
        //% block="$this last error"
        //% advanced=true
        //% weight=10
        //% help=github:unbdev-thermo/docs/reference/irthermo3/last-error
        getLastError(): ErrorCode {
            return this.error
        }

        /** Set the MLX90632 measurement mode. */
        //% blockId=unbdev_irthermo_set_mode
        //% block="$this measurement mode $mode"
        //% advanced=true
        //% weight=20
        //% help=github:unbdev-thermo/docs/reference/irthermo3/set-measurement-mode
        setMeasurementMode(mode: MeasurementMode): void {
            if (mode < MeasurementMode.Sleep || mode > MeasurementMode.Continuous) return
            this.requestedMode = mode
            if (!this.initialized) return
            this.error = ErrorCode.None
            this.setMode(mode)
        }

        /** Read the ambient temperature of the sensor in the selected unit. */
        //% blockId=unbdev_irthermo_ambient_temp
        //% block="$this ambient temperature in $unit"
        //% weight=80
        //% help=github:unbdev-thermo/docs/reference/irthermo3/ambient-temperature
        getAmbientTemp(unit: TemperatureUnit): number {
            if (!this.prepareMeasurement()) return NaN
            const celsius = this.gatherSensorTemp()
            if (this.error != ErrorCode.None) return NaN
            return convertTemperature(celsius, unit)
        }

        /** Read the surface temperature of the object in the selected unit. */
        //% blockId=unbdev_irthermo_object_temp
        //% block="$this surface temperature in $unit"
        //% weight=90
        //% help=github:unbdev-thermo/docs/reference/irthermo3/object-temperature
        getObjectTemp(unit: TemperatureUnit): number {
            if (!this.prepareMeasurement()) return NaN

            // The sensor temperature is the ambient term in the object
            // calculation; the calculation below repeats the RAM reads to
            // preserve the reference implementation's order.
            this.gatherSensorTemp()
            if (this.error != ErrorCode.None) return NaN

            const sixRAM = this.readRegister16(RAM_6)
            const nineRAM = this.readRegister16(RAM_9)
            if (this.error != ErrorCode.None) return NaN

            const cyclePosition = this.getCyclePosition()
            let lowerRAM = 0
            let upperRAM = 0
            if (cyclePosition == 1) {
                lowerRAM = this.readRegister16(RAM_4)
                upperRAM = this.readRegister16(RAM_5)
            } else if (cyclePosition == 2) {
                lowerRAM = this.readRegister16(RAM_7)
                upperRAM = this.readRegister16(RAM_8)
            } else {
                lowerRAM = this.readRegister16(RAM_4)
                upperRAM = this.readRegister16(RAM_5)
            }
            if (this.error != ErrorCode.None) return NaN

            // Object temperature requires three iterations so the previous
            // object and ambient temperatures feed the emissivity correction.
            for (let i = 0; i < 3; i++) {
                const VRta = nineRAM + this.Gb * (sixRAM / 12.0)
                const AMB = ((sixRAM / 12.0) / VRta) * 524288
                const S = (lowerRAM + upperRAM) / 2.0
                const VRto = nineRAM + this.Ka * (sixRAM / 12.0)
                const Sto = ((S / 12.0) / VRto) * 524288
                const TAdut = ((AMB - this.Eb) / this.Ea) + 25.0
                const ambientTempK = TAdut + 273.15
                const bigFraction = Sto /
                    (1 * this.Fa * this.Ha * (1 + (this.Ga * (this.TOdut - this.TO0)) + (this.Fb * (TAdut - this.TA0))))
                let objectTemp = bigFraction + Math.pow(ambientTempK, 4)
                objectTemp = Math.sqrt(Math.sqrt(Math.abs(objectTemp)))
                objectTemp = objectTemp - 273.15 - this.Hb
                this.TO0 = objectTemp
            }

            return convertTemperature(this.TO0, unit)
        }

        /** Initialize the sensor and load its calibration data. */
        begin(): boolean {
            this.error = ErrorCode.None
            this.initialized = false
            this.TO0 = 25
            this.TA0 = 25

            // Wait for the EEPROM before reading the address register; on a
            // cold start it is not yet meaningful. A missing device reads as
            // all zeroes or all ones through the controller.
            if (!this.waitForEeprom()) return false
            const deviceAddress = this.readRegister16(EE_I2C_ADDRESS)
            if (this.error != ErrorCode.None) return false
            if (deviceAddress == 0 || deviceAddress == 0xffff) {
                this.error = ErrorCode.NotPresent
                return false
            }

            this.setMode(MeasurementMode.Sleep)

            // Static calibration factors. The exponents are the datasheet
            // scaling; a zeroed read leaves the instance in NotPresent or
            // InvalidData rather than producing a plausible-looking
            // temperature.
            this.P_R = this.readRegister32(EE_P_R) * Math.pow(2, -8)
            this.P_G = this.readRegister32(EE_P_G) * Math.pow(2, -20)
            this.P_T = this.readRegister32(EE_P_T) * Math.pow(2, -44)
            this.P_O = this.readRegister32(EE_P_O) * Math.pow(2, -8)
            this.Ea = this.readRegister32(EE_Ea) * Math.pow(2, -16)
            this.Eb = this.readRegister32(EE_Eb) * Math.pow(2, -8)
            this.Fa = this.readRegister32(EE_Fa) * Math.pow(2, -46)
            this.Fb = this.readRegister32(EE_Fb) * Math.pow(2, -36)
            this.Ga = this.readRegister32(EE_Ga) * Math.pow(2, -36)
            this.Gb = this.readRegister16(EE_Gb) * Math.pow(2, -10)
            this.Ka = this.readRegister16(EE_Ka) * Math.pow(2, -10)
            this.Ha = this.readRegister16(EE_Ha) * Math.pow(2, -14)
            this.Hb = this.readRegister16(EE_Hb) * Math.pow(2, -14)

            if (this.error != ErrorCode.None) return false
            // A zeroed or truncated EEPROM read leaves the calculation
            // undefined. Report that instead of returning NaN or Infinity.
            if (this.P_G == 0 || this.Ea == 0 || this.Fa == 0 || this.Ha == 0) {
                this.error = ErrorCode.InvalidData
                return false
            }
            // Calibration is read with the sensor asleep; restore the mode the
            // caller asked for, or step mode so the next read takes one sample.
            this.setMode(this.requestedMode)
            if (this.error != ErrorCode.None) return false
            this.initialized = true
            return true
        }

        private prepareMeasurement(): boolean {
            this.error = ErrorCode.None
            if (!this.initialized && !this.begin()) return false
            if (this.getMode() != MeasurementMode.Continuous) this.setSOC()
            this.clearNewData()
            return this.waitForData()
        }

        private waitForEeprom(): boolean {
            const start = control.millis()
            while (this.eepromBusy()) {
                if (this.error != ErrorCode.None) return false
                if (control.millis() - start > MAX_WAIT_MS) {
                    this.error = ErrorCode.Timeout
                    return false
                }
                control.waitMicros(1000)
            }
            return true
        }

        private waitForData(): boolean {
            const start = control.millis()
            while (!this.dataAvailable()) {
                if (this.error != ErrorCode.None) return false
                if (control.millis() - start > MAX_WAIT_MS) {
                    this.error = ErrorCode.Timeout
                    return false
                }
                control.waitMicros(1000)
            }
            return true
        }

        private readRegister16(addr: number): number {
            UNBdevBoard.i2cWriteNumber(this.address, addr, NumberFormat.Int16BE,
                true, UNBdevBoard.Board.Integrated, this.port)
            const buffer = UNBdevBoard.i2cReadNoMemoryAddress(this.address, 2,
                UNBdevBoard.Board.Integrated, this.port)
            if (buffer.length < 2) {
                this.error = ErrorCode.NotPresent
                return 0
            }
            return (buffer.getUint8(0) << 8) | buffer.getUint8(1)
        }

        private readRegister32(addr: number): number {
            const lower = this.readRegister16(addr)
            const upper = this.readRegister16(addr + 1)
            if (this.error != ErrorCode.None) return 0
            return (upper << 16) | lower
        }

        private writeRegister16(addr: number, value: number): void {
            const buffer = pins.createBuffer(4)
            buffer.setNumber(NumberFormat.UInt8LE, 0, addr >> 8)
            buffer.setNumber(NumberFormat.UInt8LE, 1, addr & 0xff)
            buffer.setNumber(NumberFormat.UInt8LE, 2, value >> 8)
            buffer.setNumber(NumberFormat.UInt8LE, 3, value & 0xff)
            UNBdevBoard.i2cWriteBuffer(this.address, buffer,
                UNBdevBoard.Board.Integrated, this.port)
        }

        private getStatus(): number {
            return this.readRegister16(REG_STATUS)
        }

        private eepromBusy(): boolean {
            return (this.getStatus() & (1 << BIT_EEPROM_BUSY)) != 0
        }

        private dataAvailable(): boolean {
            return (this.getStatus() & (1 << BIT_NEW_DATA)) != 0
        }

        private getCyclePosition(): number {
            return (this.getStatus() >> BIT_CYCLE_POS) & 0x1f
        }

        private clearNewData(): void {
            let status = this.getStatus()
            status &= ~(1 << BIT_NEW_DATA)
            this.writeRegister16(REG_STATUS, status)
        }

        private setSOC(): void {
            let controlRegister = this.readRegister16(REG_CONTROL)
            controlRegister |= (1 << BIT_SOC)
            this.writeRegister16(REG_CONTROL, controlRegister)
        }

        private getMode(): MeasurementMode {
            const controlRegister = this.readRegister16(REG_CONTROL)
            return ((controlRegister >> BIT_MODE) & 0x03) as MeasurementMode
        }

        private setMode(mode: MeasurementMode): void {
            let controlRegister = this.readRegister16(REG_CONTROL)
            controlRegister &= ~(0x0003 << BIT_MODE)
            controlRegister |= (mode << BIT_MODE)
            this.writeRegister16(REG_CONTROL, controlRegister)
        }

        private gatherSensorTemp(): number {
            const sixRAM = this.readRegister16(RAM_6)
            const nineRAM = this.readRegister16(RAM_9)
            if (this.error != ErrorCode.None) return NaN

            const VRta = nineRAM + this.Gb * (sixRAM / 12.0)
            if (VRta == 0) {
                this.error = ErrorCode.InvalidData
                return NaN
            }
            const AMB = ((sixRAM / 12.0) / VRta) * 524288
            return this.P_O + ((AMB - this.P_R) / this.P_G) +
                (this.P_T * Math.pow((AMB - this.P_R), 2))
        }
    }

    /** Create an IR Thermo 3 on a UNBdev.board Click socket. */
    //% blockId=unbdev_irthermo_create
    //% block="UNBdev.board IR Thermo 3 on Click $socket"
    //% blockSetVariable="irThermo"
    //% weight=100
    //% help=github:unbdev-thermo/docs/reference/irthermo3/create
    export function createIRThermo(socket: UNBdevClick.Socket): IRThermo3 {
        return new IRThermo3(socket)
    }

    /** Convert a Celsius reading to the selected unit. */
    //% blockHidden=true
    export function convertTemperature(celsius: number, unit: TemperatureUnit): number {
        return unit == TemperatureUnit.Fahrenheit ? celsius * 9.0 / 5.0 + 32.0 : celsius
    }

    /** Override the address for a board with a different MLX90632 strap. */
    //% blockHidden=true
    export function setDefaultAddress(address: number): void {
        if (address < 0x08 || address > 0x77) return
        defaultAddress = address
    }
}
