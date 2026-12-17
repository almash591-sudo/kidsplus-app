package app.kidsplus.kiosk;

import android.content.Context;
import android.content.SharedPreferences;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/**
 * Данные киоска — только на телефоне (личное хранилище приложения): PIN настроек телефона,
 * подписка VPN и готовые настройки sing-box, режим «без VPN», код привязки из QR-кода.
 */
public final class Store {
    private static final String PBKDF2_PREFIX = "pbkdf2:";
    private static final int PBKDF2_ITERATIONS = 60_000;
    private static final int PBKDF2_KEY_BITS = 256;

    private final SharedPreferences p;

    public Store(Context c) {
        p = c.getApplicationContext().getSharedPreferences("kiosk", Context.MODE_PRIVATE);
    }

    private static String toHex(byte[] d) {
        StringBuilder sb = new StringBuilder(d.length * 2);
        for (byte b : d) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    private static String legacyHash(String salt, String pin) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256")
                    .digest((salt + ":" + pin).getBytes(StandardCharsets.UTF_8));
            return toHex(d);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String hash(String salt, String pin) {
        try {
            PBEKeySpec spec = new PBEKeySpec(
                    pin.toCharArray(),
                    salt.getBytes(StandardCharsets.UTF_8),
                    PBKDF2_ITERATIONS,
                    PBKDF2_KEY_BITS);
            byte[] d = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                    .generateSecret(spec)
                    .getEncoded();
            spec.clearPassword();
            return PBKDF2_PREFIX + toHex(d);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public boolean hasPin() {
        return p.contains("pin_hash");
    }

    public void setPin(String pin) {
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        String s = android.util.Base64.encodeToString(salt, android.util.Base64.NO_WRAP);
        p.edit()
                .putString("pin_salt", s)
                .putString("pin_hash", hash(s, pin))
                .putInt("pin_fails", 0)
                .putLong("pin_lock_until", 0)
                .apply();
    }

    public boolean checkPin(String pin) {
        String salt = p.getString("pin_salt", "");
        String stored = p.getString("pin_hash", "");
        if (stored.startsWith(PBKDF2_PREFIX)) {
            return MessageDigest.isEqual(
                    hash(salt, pin).getBytes(StandardCharsets.UTF_8),
                    stored.getBytes(StandardCharsets.UTF_8));
        }
        // Плавный переход со старого SHA-256 на PBKDF2 при первом верном вводе PIN.
        boolean ok = MessageDigest.isEqual(
                legacyHash(salt, pin).getBytes(StandardCharsets.UTF_8),
                stored.getBytes(StandardCharsets.UTF_8));
        if (ok) setPin(pin);
        return ok;
    }

    /** Сколько миллисекунд осталось до следующей попытки ввода PIN (0 — можно вводить). */
    public long pinLockoutRemainingMs() {
        long until = p.getLong("pin_lock_until", 0);
        return Math.max(0L, until - System.currentTimeMillis());
    }

    /** Учёт неверных попыток PIN: защита от перебора на телефоне. */
    public long recordPinFailure() {
        int fails = p.getInt("pin_fails", 0) + 1;
        long cooldownMs = 0L;
        if (fails >= 10) cooldownMs = 5 * 60_000L;
        else if (fails >= 8) cooldownMs = 2 * 60_000L;
        else if (fails >= 5) cooldownMs = 30_000L;
        long until = cooldownMs > 0 ? System.currentTimeMillis() + cooldownMs : 0L;
        p.edit().putInt("pin_fails", fails).putLong("pin_lock_until", until).apply();
        return cooldownMs;
    }

    public void resetPinFailures() {
        p.edit().putInt("pin_fails", 0).putLong("pin_lock_until", 0).apply();
    }

    /** Что ввёл родитель: ссылки vless:// или адрес подписки. */
    public String vpnSource() {
        return p.getString("vpn_source", "");
    }

    public String vpnConfig() {
        return p.getString("vpn_config", null);
    }

    public boolean hasVpnConfig() {
        return vpnConfig() != null;
    }

    public void setVpn(String source, String config) {
        p.edit().putString("vpn_source", source).putString("vpn_config", config).apply();
    }

    /** Адрес или ссылки VPN из QR-кода (этап 53), если подключить сразу не вышло: их видно в настройках. */
    public void setVpnSource(String source) {
        p.edit().putString("vpn_source", source).apply();
    }

    /** VPN не нужен (семья не в России, этап 53): интернет напрямую, постоянного VPN нет. */
    public boolean isVpnOff() {
        return p.getBoolean("vpn_off", false);
    }

    public void setVpnOff(boolean v) {
        p.edit().putBoolean("vpn_off", v).commit();
    }

    /** Без PIN и без VPN (если он нужен) к ребёнку нельзя — сначала настройка телефона. */
    public boolean needsSetup() {
        return !hasPin() || (!hasVpnConfig() && !isVpnOff());
    }

    /** Код привязки из QR-кода настройки: детское приложение откроет его один раз. */
    public String pendingPair() {
        return p.getString("pending_pair", null);
    }

    public void setPendingPair(String code) {
        if (code == null) p.edit().remove("pending_pair").apply();
        else p.edit().putString("pending_pair", code).apply();
    }

    /** Идёт настройка VPN — постоянный VPN без блокировки, чтобы скачать подписку. */
    public boolean isConfiguring() {
        return p.getBoolean("configuring", false);
    }

    public void setConfiguring(boolean v) {
        p.edit().putBoolean("configuring", v).commit();
    }

    /** Сколько VPN работает без блокировки, пока родитель входит в сеть отеля или аэропорта. */
    public static final long PORTAL_MS = 10 * 60 * 1000L;

    /** Идёт вход в сеть со страницей входа: без блокировки, иначе страница не откроется. */
    public boolean isPortal() {
        return System.currentTimeMillis() < p.getLong("portal_until", 0);
    }

    public void setPortal(boolean v) {
        p.edit().putLong("portal_until", v ? System.currentTimeMillis() + PORTAL_MS : 0).commit();
    }

    /** Сколько длится выход из киоска по PIN (потом и после перезагрузки — снова киоск). */
    public static final long SUSPEND_MS = 30 * 60 * 1000L;

    public boolean isSuspended() {
        return System.currentTimeMillis() < p.getLong("suspended_until", 0);
    }

    public void setSuspended(boolean v) {
        p.edit()
                .putLong("suspended_until", v ? System.currentTimeMillis() + SUSPEND_MS : 0)
                .commit();
    }
}
