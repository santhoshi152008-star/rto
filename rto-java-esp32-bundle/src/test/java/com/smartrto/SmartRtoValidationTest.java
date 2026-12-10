package com.smartrto;

import com.smartrto.util.PasswordUtil;
import com.smartrto.util.RegistrationNumberGenerator;
import com.smartrto.util.ValidationUtil;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SmartRtoValidationTest {

    @Test
    void testBcryptHashingAndVerification() {
        String hash = PasswordUtil.hashPassword("Officer@123");
        assertNotNull(hash);
        assertTrue(hash.startsWith("$2"));
        assertTrue(PasswordUtil.verifyPassword("Officer@123", hash));
        assertFalse(PasswordUtil.verifyPassword("WrongPass", hash));
    }

    @Test
    void testRegistrationNumberFormatting() {
        assertEquals("SIM-01-AA-0001", RegistrationNumberGenerator.format("SIM-01", "AA", 1));
        assertEquals("SIM-02-AB-0042", RegistrationNumberGenerator.format("SIM-02", "AB", 42));
        assertTrue(ValidationUtil.isValidRegistrationNumber("SIM-01-AA-0001"));
    }

    @Test
    void testRfidAndVehicleIdentifierValidation() {
        assertEquals("A1B2C3D4", ValidationUtil.normalizeRfidUid(" a1 b2 c3 d4 "));
        assertTrue(ValidationUtil.isValidRfidUid("A1B2C3D4"));
        assertFalse(ValidationUtil.isValidRfidUid("XYZ123"));
        assertTrue(ValidationUtil.isValidChassisNumber("MAT624101P1A00011"));
        assertTrue(ValidationUtil.isValidEngineNumber("ENGTT2026EV0011"));
    }
}
