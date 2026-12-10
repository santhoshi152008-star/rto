package com.smartrto.util;

import java.util.regex.Pattern;

public final class ValidationUtil {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^[0-9+\\-\\s]{7,15}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern RFID_UID_PATTERN = Pattern.compile("^[A-F0-9]{8,16}$");
    private static final Pattern CHASSIS_PATTERN = Pattern.compile("^[A-Z0-9]{10,20}$");
    private static final Pattern ENGINE_PATTERN = Pattern.compile("^[A-Z0-9]{8,20}$");
    private static final Pattern REG_NO_PATTERN = Pattern.compile("^[A-Z0-9]{2,6}-\\d{2}-[A-Z]{2}-\\d{4}$");

    private ValidationUtil() {}

    public static boolean isNotBlank(String val) {
        return val != null && !val.trim().isEmpty();
    }

    public static boolean isValidPhone(String phone) {
        return phone != null && PHONE_PATTERN.matcher(phone.trim()).matches();
    }

    public static boolean isValidEmail(String email) {
        return email != null && EMAIL_PATTERN.matcher(email.trim()).matches();
    }

    public static String normalizeRfidUid(String uid) {
        if (uid == null) return "";
        return uid.trim().replaceAll("\\s+", "").toUpperCase();
    }

    public static boolean isValidRfidUid(String uid) {
        return RFID_UID_PATTERN.matcher(normalizeRfidUid(uid)).matches();
    }

    public static boolean isValidChassisNumber(String chassis) {
        return chassis != null && CHASSIS_PATTERN.matcher(chassis.trim().toUpperCase()).matches();
    }

    public static boolean isValidEngineNumber(String engine) {
        return engine != null && ENGINE_PATTERN.matcher(engine.trim().toUpperCase()).matches();
    }

    public static boolean isValidRegistrationNumber(String regNo) {
        return regNo != null && REG_NO_PATTERN.matcher(regNo.trim().toUpperCase()).matches();
    }
}
