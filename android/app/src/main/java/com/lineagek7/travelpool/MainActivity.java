package com.lineagek7.travelpool;

import android.webkit.ValueCallback;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * 여행 공금 지갑 — Android shell.
 *
 * The whole app is the web page in assets/public. This class only adds the one
 * thing a WebView cannot do by itself: make the phone's back button behave.
 *
 * Back does what the person in front of the screen expects, in this order:
 *   1. a sheet is open      -> close the sheet
 *   2. another tab is open  -> go to the 공금(pool) tab
 *   3. already on 공금      -> first press shows "한 번 더 누르면 앱을 닫아요",
 *                              a second press within 2s closes the app
 * The web page decides (window.__tpBack in index.html) and answers '1' when it
 * handled the press, '0' when the app may close.
 */
public class MainActivity extends BridgeActivity {

    private static final String BACK_JS =
        "(function(){try{return (window.__tpBack && window.__tpBack())?'1':'0';}catch(e){return '0';}})()";

    @Override
    public void onBackPressed() {
        final WebView webView = (this.bridge != null) ? this.bridge.getWebView() : null;
        if (webView == null) {
            closeApp();
            return;
        }
        webView.evaluateJavascript(BACK_JS, new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (value != null && value.indexOf('1') >= 0) {
                    return; // the page handled it
                }
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        closeApp();
                    }
                });
            }
        });
    }

    private void closeApp() {
        super.onBackPressed();
    }
}
