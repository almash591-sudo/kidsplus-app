package app.kidsplus.kiosk;

import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/**
 * Киоск: детское приложение в WebView (адрес — capacitor.config.json), вместо рабочего стола,
 * в режиме блокировки задачи. Первый запуск без PIN или VPN — сразу настройки телефона.
 * После настройки по QR-коду (этап 53) детское приложение само привязывается к ребёнку.
 */
public class MainActivity extends BridgeActivity {
    /** На экране луны без сети — 3 с; аварийный нативный выход при 502/сбое JS — 7 с. */
    private static final long OFFLINE_HOLD_MS = 3_000L;
    private static final long EMERGENCY_HOLD_MS = 7_000L;

    /** Ждём VPN, чтобы открыть ссылку привязки, — иначе она не дойдёт до сервера. */
    private final Runnable onVpn = () -> runOnUiThread(this::openPendingPair);
    private final Handler gestureHandler = new Handler(Looper.getMainLooper());
    private final Runnable openNativeSettings =
            () -> startActivity(new Intent(this, SettingsActivity.class));
    private boolean holdingCorner;
    private float downX;
    private float downY;
    private int touchSlop;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KioskPlugin.class);
        super.onCreate(savedInstanceState);
        touchSlop = ViewConfiguration.get(this).getScaledTouchSlop();
        // Книжная; альбомную на время видео включает детское приложение (KioskPlugin).
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        // Android 14–16 (predictive back): «Назад» листает историю детского приложения, не закрывая киоск.
        getOnBackPressedDispatcher()
                .addCallback(
                        this,
                        new OnBackPressedCallback(true) {
                            @Override
                            public void handleOnBackPressed() {
                                if (bridge != null && bridge.getWebView().canGoBack()) {
                                    bridge.getWebView().goBack();
                                }
                            }
                        });
    }

    @Override
    public void onResume() {
        super.onResume();
        // Ребёнок снова в киоске — вход в сеть закончен, VPN снова с блокировкой.
        new Store(this).setPortal(false);
        Policy.apply(this);
        Policy.lockTask(this);
        Store s = new Store(this);
        if (s.needsSetup()) {
            startActivity(new Intent(this, SettingsActivity.class));
            return;
        }
        if (s.isVpnOff()) KeepAlive.ensure(this);
        else VpnState.ensureRunning(this);
        VpnState.listen(onVpn);
        openPendingPair();
    }

    @Override
    public void onPause() {
        super.onPause();
        VpnState.unlisten(onVpn);
        cancelCornerHold();
    }

    /**
     * Нативный родительский жест в правом верхнем углу:
     * - на локальной странице offline.html (где мост Capacitor может не внедриться) — 3 секунды;
     * - на любой другой странице — 7 секунд как аварийный выход при 502 или краше JS,
     *   не мешая обычному 3-секундному ParentCorner в детском приложении.
     */
    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                cancelCornerHold();
                if (isInParentCorner(event.getX(), event.getY())) {
                    holdingCorner = true;
                    downX = event.getX();
                    downY = event.getY();
                    long delay = isMoonScreen() ? OFFLINE_HOLD_MS : EMERGENCY_HOLD_MS;
                    gestureHandler.postDelayed(openNativeSettings, delay);
                }
                break;
            case MotionEvent.ACTION_MOVE:
                if (holdingCorner) {
                    float dx = event.getX() - downX;
                    float dy = event.getY() - downY;
                    if (dx * dx + dy * dy > (float) touchSlop * touchSlop
                            || !isInParentCorner(event.getX(), event.getY())) {
                        cancelCornerHold();
                    }
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
            case MotionEvent.ACTION_POINTER_DOWN:
                cancelCornerHold();
                break;
            default:
                break;
        }
        return super.dispatchTouchEvent(event);
    }

    private boolean isMoonScreen() {
        if (bridge == null || bridge.getWebView() == null) return false;
        String url = bridge.getWebView().getUrl();
        return url != null && "offline.html".equals(Uri.parse(url).getLastPathSegment());
    }

    private boolean isInParentCorner(float x, float y) {
        View decor = getWindow().getDecorView();
        int width = decor.getWidth();
        int height = decor.getHeight();
        if (width <= 0 || height <= 0) return false;
        float density = getResources().getDisplayMetrics().density;
        int minCorner = (int) ((isMoonScreen() ? 120 : 88) * density + 0.5f);
        int maxCorner = (int) ((isMoonScreen() ? 180 : 120) * density + 0.5f);
        int cornerWidth = Math.min(maxCorner, Math.max(minCorner, width / 4));
        int cornerHeight = Math.min(maxCorner, Math.max(minCorner, height / 5));
        return x >= width - cornerWidth && y <= cornerHeight;
    }

    private void cancelCornerHold() {
        holdingCorner = false;
        gestureHandler.removeCallbacks(openNativeSettings);
    }

    /** Код привязки из QR-кода настройки — один раз, когда есть связь с сервером. */
    private void openPendingPair() {
        Store s = new Store(this);
        String code = s.pendingPair();
        if (code == null || bridge == null || s.needsSetup()) return;
        if (!s.isVpnOff() && VpnState.status() != VpnState.Status.CONNECTED) return;
        String base = CallWaiter.baseUrl(this);
        if (base == null) return;
        s.setPendingPair(null);
        bridge.getWebView().loadUrl(Provisioning.pairUrl(base, code));
    }
}
