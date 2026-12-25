package org.kde.connect.material3;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KdeConnectPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
