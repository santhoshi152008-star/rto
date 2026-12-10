/*
 * SMART RTO VEHICLE VERIFICATION GATE — ESP32 + RC522 + 16x2 I2C LCD + LEDs + Buzzer
 *
 * Line-Delimited USB Serial Protocol (115200 baud):
 *   ESP32 -> Java Host : UID:<HEX_UID>\n
 *   Java Host -> ESP32 : VERIFIED:<REG_NO>:<OWNER_NAME>\n
 *   Java Host -> ESP32 : NOT_FOUND:<HEX_UID>\n
 *
 * Required Arduino Libraries:
 *   - MFRC522 by GithubCommunity
 *   - LiquidCrystal_I2C by Frank de Brabander
 */

#include <SPI.h>
#include <Wire.h>
#include <MFRC522.h>
#include <LiquidCrystal_I2C.h>

// RC522 SPI Pins (ESP32 VSPI)
#define SS_PIN    5
#define RST_PIN   22

// Output Feedback Pins
#define GREEN_LED_PIN  26
#define RED_LED_PIN    27
#define BUZZER_PIN     25

// I2C LCD (SDA = GPIO 21, SCL = GPIO 22/19 — note: if RST_PIN is 22, use GPIO 4 for RC522 RST!)
// IMPORTANT: Standard ESP32 I2C SCL is GPIO 22. We assign RC522 RST to GPIO 4 to avoid conflict.
#undef RST_PIN
#define RST_PIN 4

MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);

String lastScannedUid = "";
unsigned long lastScanMillis = 0;
const unsigned long DEBOUNCE_MS = 2500;

void showIdleScreen() {
  digitalWrite(GREEN_LED_PIN, LOW);
  digitalWrite(RED_LED_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("SMART RTO GATE");
  lcd.setCursor(0, 1);
  lcd.print("SCAN RFID TAG...");
}

void setup() {
  Serial.begin(115200);
  while (!Serial) {
    delay(10);
  }

  pinMode(GREEN_LED_PIN, OUTPUT);
  pinMode(RED_LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();

  SPI.begin(18, 19, 23, SS_PIN);
  rfid.PCD_Init();

  showIdleScreen();
  Serial.println("READY:ESP32_RTO_GATE");
}

String readCardUidHex() {
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) {
      uid += "0";
    }
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  return uid;
}

void handleHostResponse(const String& line) {
  if (line.startsWith("VERIFIED:")) {
    // Expected format: VERIFIED:SIM-01-AA-0001:Priya Sharma
    int firstColon = line.indexOf(':');
    int secondColon = line.indexOf(':', firstColon + 1);
    String regNo = (secondColon > firstColon)
                     ? line.substring(firstColon + 1, secondColon)
                     : line.substring(firstColon + 1);

    digitalWrite(RED_LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(GREEN_LED_PIN, HIGH);

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("VERIFIED");
    lcd.setCursor(0, 1);
    lcd.print(regNo.substring(0, min((int)regNo.length(), 16)));

    delay(3500);
    showIdleScreen();
  } else if (line.startsWith("NOT_FOUND")) {
    digitalWrite(GREEN_LED_PIN, LOW);
    digitalWrite(RED_LED_PIN, HIGH);

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("VEHICLE NOT");
    lcd.setCursor(0, 1);
    lcd.print("FOUND");

    // Audible alert pattern on Buzzer
    for (int i = 0; i < 3; i++) {
      digitalWrite(BUZZER_PIN, HIGH);
      delay(250);
      digitalWrite(BUZZER_PIN, LOW);
      delay(150);
    }

    delay(2500);
    showIdleScreen();
  }
}

void loop() {
  // 1. Check for incoming verification responses from Java Host
  if (Serial.available() > 0) {
    String response = Serial.readStringUntil('\n');
    response.trim();
    if (response.length() > 0) {
      handleHostResponse(response);
    }
  }

  // 2. Poll RC522 for RFID tags
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  String uidHex = readCardUidHex();
  unsigned long now = millis();

  if (uidHex == lastScannedUid && (now - lastScanMillis) < DEBOUNCE_MS) {
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
    return;
  }

  lastScannedUid = uidHex;
  lastScanMillis = now;

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("CHECKING UID...");
  lcd.setCursor(0, 1);
  lcd.print(uidHex.substring(0, min((int)uidHex.length(), 16)));

  // Emit line-delimited UID payload to Java Desktop Host
  Serial.print("UID:");
  Serial.println(uidHex);

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}
