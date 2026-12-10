# Hardware Wiring Documentation — ESP32 + RC522 + 16x2 I2C LCD + LEDs + Buzzer

## 1. Bill of Materials
- **ESP32 DevKit v1** (30-pin or 38-pin module, 3.3V logic)
- **MFRC522 RFID Reader Module** (13.56 MHz SPI, **3.3V ONLY** — never connect to 5V)
- **16x2 Character LCD with PCF8574 I2C Backpack** (Default address `0x27` or `0x3F`)
- **Green LED (5mm)** + `220 Ω` current-limiting resistor
- **Red LED (5mm)** + `220 Ω` current-limiting resistor
- **Active Buzzer (3.3V / 5V compatible)**
- **USB Data Cable** (Micro-USB or USB-C depending on ESP32 board)

## 2. Pinout Wiring Matrix

### A. RC522 RFID Reader (SPI Bus — 3.3V Logic)
| RC522 Pin | ESP32 GPIO | Purpose |
|-----------|------------|---------|
| `SDA (SS)`| `GPIO 5`   | SPI Chip Select |
| `SCK`     | `GPIO 18`  | SPI Clock |
| `MOSI`    | `GPIO 23`  | Master Out Slave In |
| `MISO`    | `GPIO 19`  | Master In Slave Out |
| `IRQ`     | Unconnected| Not required |
| `GND`     | `GND`      | Common Ground |
| `RST`     | `GPIO 4`   | Hardware Reset (kept off GPIO 22 to preserve I2C SCL) |
| `3.3V`    | `3.3V`     | Regulated 3.3V Power |

### B. 16x2 I2C LCD Display
| LCD I2C Pin | ESP32 Pin | Purpose |
|-------------|-----------|---------|
| `GND`       | `GND`     | Common Ground |
| `VCC`       | `VIN / 5V`| Backlight & HD44780 contrast power |
| `SDA`       | `GPIO 21` | I2C Data |
| `SCL`       | `GPIO 22` | I2C Clock |

### C. Verification Indicators & Buzzer
| Component | Anode (+) Pin | Cathode (-) Pin | Behavior |
|-----------|---------------|-----------------|----------|
| Green LED | `GPIO 26` via `220 Ω` | `GND` | ON for 3.5s on `VERIFIED` |
| Red LED   | `GPIO 27` via `220 Ω` | `GND` | ON for 3.5s on `NOT_FOUND` |
| Buzzer    | `GPIO 25`             | `GND` | 3 alert pulses on `NOT_FOUND` |

## 3. Serial Communication Protocol (115200 Baud, 8N1)
1. **ESP32 -> Java**: `UID:A1B2C3D4\n`
2. **Java -> ESP32 (Match)**: `VERIFIED:SIM-01-AA-0001:Priya Sharma\n`
   - Green LED ON, LCD Line 1: `VERIFIED`, LCD Line 2: `SIM-01-AA-0001`
3. **Java -> ESP32 (Unknown)**: `NOT_FOUND:DEADBEEF\n`
   - Red LED ON, Buzzer alerts 3x, LCD Line 1: `VEHICLE NOT`, Line 2: `FOUND`
