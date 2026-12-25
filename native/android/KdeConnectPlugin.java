package org.kde.connect.material3;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.cert.X509CertificateHolder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder;
import org.bouncycastle.operator.ContentSigner;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/**
 * Native Android implementation of the KDE Connect protocol (v7).
 * Speaks directly to Fedora / Linux / Windows / macOS kdeconnectd over LAN:
 *  - UDP broadcast & unicast identity discovery on port 1716
 *  - TCP + mutual TLS upgrade (official KDE Connect client/server role reversal)
 *  - Line-delimited JSON packets for pair, ping, battery, clipboard, findmyphone,
 *    lock, mousepad, presenter, mpris, systemvolume, runcommand, share, notification, sms.
 */
@CapacitorPlugin(name = "KdeConnect")
public class KdeConnectPlugin extends Plugin {
    private static final String TAG = "KdeConnectNative";
    private static final int UDP_PORT = 1716;
    private static final int TCP_PORT_MIN = 1716;
    private static final int TCP_PORT_MAX = 1764;
    private static final int PROTOCOL_VERSION = 7;

    private static final String PREFS_NAME = "kdeconnect_native_prefs";
    private static final String KEY_DEVICE_ID = "device_id";
    private static final String KEY_DEVICE_NAME = "device_name";
    private static final String KEY_KEYSTORE = "keystore_b64";
    private static final String KEY_PAIRED_IDS = "paired_ids";
    private static final String KEY_CUSTOM_IPS = "custom_ips";
    private static final String KEYSTORE_PASS = "kdeconnect_local";
    private static final String KEY_ALIAS = "kdeconnect";

    private static final String[] INCOMING_CAPABILITIES = new String[]{
            "kdeconnect.pair",
            "kdeconnect.ping",
            "kdeconnect.battery",
            "kdeconnect.battery.request",
            "kdeconnect.clipboard",
            "kdeconnect.clipboard.connect",
            "kdeconnect.findmyphone.request",
            "kdeconnect.lock",
            "kdeconnect.mpris",
            "kdeconnect.mpris.request",
            "kdeconnect.systemvolume",
            "kdeconnect.runcommand",
            "kdeconnect.notification",
            "kdeconnect.notification.action",
            "kdeconnect.notification.reply",
            "kdeconnect.share.request"
    };

    private static final String[] OUTGOING_CAPABILITIES = new String[]{
            "kdeconnect.pair",
            "kdeconnect.ping",
            "kdeconnect.battery",
            "kdeconnect.battery.request",
            "kdeconnect.clipboard",
            "kdeconnect.clipboard.connect",
            "kdeconnect.findmyphone.request",
            "kdeconnect.lock",
            "kdeconnect.lock.request",
            "kdeconnect.mousepad.request",
            "kdeconnect.presenter",
            "kdeconnect.mpris",
            "kdeconnect.mpris.request",
            "kdeconnect.systemvolume.request",
            "kdeconnect.runcommand.request",
            "kdeconnect.share.request",
            "kdeconnect.notification.reply",
            "kdeconnect.notification.action",
            "kdeconnect.sms.request"
    };

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Map<String, PeerConnection> connections = new ConcurrentHashMap<>();
    private final Map<String, JSObject> knownDevices = new ConcurrentHashMap<>();
    private final Set<String> pairedIds = Collections.synchronizedSet(new HashSet<>());
    private final Set<String> customIps = Collections.synchronizedSet(new HashSet<>());
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private volatile boolean running = false;
    private int activeTcpPort = TCP_PORT_MIN;
    private DatagramSocket udpSocket;
    private ServerSocket tcpServerSocket;
    private SSLContext sslContext;
    private X509Certificate localCertificate;
    private WifiManager.MulticastLock multicastLock;
    private ClipboardManager clipboardManager;
    private ClipboardManager.OnPrimaryClipChangedListener clipListener;
    private String lastClipboardSent = "";

    private String deviceId;
    private String deviceName;

    private static class PeerConnection {
        final String deviceId;
        final String host;
        final SSLSocket socket;
        final OutputStream out;
        final String verificationKey;

        PeerConnection(String deviceId, String host, SSLSocket socket, String verificationKey) throws Exception {
            this.deviceId = deviceId;
            this.host = host;
            this.socket = socket;
            this.out = socket.getOutputStream();
            this.verificationKey = verificationKey;
        }

        synchronized void sendPacket(JSONObject packet) throws Exception {
            byte[] bytes = (packet.toString() + "\n").getBytes(StandardCharsets.UTF_8);
            out.write(bytes);
            out.flush();
        }

        void closeQuietly() {
            try {
                socket.close();
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public void load() {
        super.load();
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        deviceId = prefs.getString(KEY_DEVICE_ID, null);
        if (deviceId == null || deviceId.length() < 16) {
            deviceId = UUID.randomUUID().toString().replace("-", "");
            prefs.edit().putString(KEY_DEVICE_ID, deviceId).apply();
        }
        String defaultName = Build.MODEL != null && !Build.MODEL.isEmpty() ? Build.MODEL : "Android Phone";
        deviceName = prefs.getString(KEY_DEVICE_NAME, defaultName);

        Set<String> savedPaired = prefs.getStringSet(KEY_PAIRED_IDS, null);
        if (savedPaired != null) pairedIds.addAll(savedPaired);

        Set<String> savedIps = prefs.getStringSet(KEY_CUSTOM_IPS, null);
        if (savedIps != null) customIps.addAll(savedIps);

        setupClipboardListener();
    }

    private void setupClipboardListener() {
        mainHandler.post(() -> {
            try {
                clipboardManager = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
                if (clipboardManager == null) return;
                clipListener = () -> {
                    try {
                        ClipData clip = clipboardManager.getPrimaryClip();
                        if (clip == null || clip.getItemCount() == 0) return;
                        CharSequence cs = clip.getItemAt(0).coerceToText(getContext());
                        if (cs == null) return;
                        String text = cs.toString();
                        if (text.isEmpty() || text.equals(lastClipboardSent)) return;
                        lastClipboardSent = text;
                        JSObject ev = new JSObject();
                        ev.put("content", text);
                        ev.put("source", deviceName);
                        ev.put("direction", "local");
                        notifyListeners("clipboardUpdate", ev);
                        broadcastClipboardToPaired(text);
                    } catch (Exception e) {
                        Log.w(TAG, "Clipboard listener error", e);
                    }
                };
                clipboardManager.addPrimaryClipChangedListener(clipListener);
            } catch (Exception e) {
                Log.w(TAG, "Unable to attach clipboard listener", e);
            }
        });
    }

    private void savePairedIds() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putStringSet(KEY_PAIRED_IDS, new HashSet<>(pairedIds)).apply();
    }

    private void saveCustomIps() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putStringSet(KEY_CUSTOM_IPS, new HashSet<>(customIps)).apply();
    }

    private synchronized void ensureSslContext() throws Exception {
        if (sslContext != null) return;

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String savedKs = prefs.getString(KEY_KEYSTORE, null);
        KeyStore ks = KeyStore.getInstance(KeyStore.getDefaultType());

        if (savedKs != null) {
            byte[] ksBytes = Base64.decode(savedKs, Base64.DEFAULT);
            ks.load(new ByteArrayInputStream(ksBytes), KEYSTORE_PASS.toCharArray());
            localCertificate = (X509Certificate) ks.getCertificate(KEY_ALIAS);
        } else {
            ks.load(null, null);
            KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
            kpg.initialize(2048, new SecureRandom());
            KeyPair keyPair = kpg.generateKeyPair();

            Calendar cal = Calendar.getInstance();
            cal.add(Calendar.DAY_OF_YEAR, -1);
            Date notBefore = cal.getTime();
            cal.add(Calendar.YEAR, 10);
            Date notAfter = cal.getTime();

            X500Name dn = new X500Name("CN=" + deviceId + ",O=KDE,OU=KDE Connect");
            BigInteger serial = new BigInteger(64, new SecureRandom());
            ContentSigner signer = new JcaContentSignerBuilder("SHA256WithRSAEncryption")
                    .build(keyPair.getPrivate());
            JcaX509v3CertificateBuilder certBuilder = new JcaX509v3CertificateBuilder(
                    dn, serial, notBefore, notAfter, dn, keyPair.getPublic()
            );
            X509CertificateHolder holder = certBuilder.build(signer);
            localCertificate = new JcaX509CertificateConverter().getCertificate(holder);

            ks.setKeyEntry(KEY_ALIAS, (PrivateKey) keyPair.getPrivate(), KEYSTORE_PASS.toCharArray(), new Certificate[]{localCertificate});
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ks.store(baos, KEYSTORE_PASS.toCharArray());
            prefs.edit().putString(KEY_KEYSTORE, Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)).apply();
        }

        KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        kmf.init(ks, KEYSTORE_PASS.toCharArray());

        TrustManager[] trustAll = new TrustManager[]{
                new X509TrustManager() {
                    public X509Certificate[] getAcceptedIssuers() {
                        return new X509Certificate[0];
                    }

                    public void checkClientTrusted(X509Certificate[] certs, String authType) {
                    }

                    public void checkServerTrusted(X509Certificate[] certs, String authType) {
                    }
                }
        };

        sslContext = SSLContext.getInstance("TLS");
        sslContext.init(kmf.getKeyManagers(), trustAll, new SecureRandom());
    }

    private JSONObject buildIdentityPacket() throws Exception {
        JSONObject body = new JSONObject();
        body.put("deviceId", deviceId);
        body.put("deviceName", deviceName);
        body.put("deviceType", "phone");
        body.put("protocolVersion", PROTOCOL_VERSION);
        body.put("tcpPort", activeTcpPort);

        JSONArray inCaps = new JSONArray();
        for (String c : INCOMING_CAPABILITIES) inCaps.put(c);
        body.put("incomingCapabilities", inCaps);

        JSONArray outCaps = new JSONArray();
        for (String c : OUTGOING_CAPABILITIES) outCaps.put(c);
        body.put("outgoingCapabilities", outCaps);

        JSONObject packet = new JSONObject();
        packet.put("id", System.currentTimeMillis());
        packet.put("type", "kdeconnect.identity");
        packet.put("body", body);
        return packet;
    }

    private String computeVerificationKey(Certificate peerCert) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] a = localCertificate.getEncoded();
            byte[] b = peerCert.getEncoded();
            // Sort lexicographically so both phone and Fedora compute the exact same key
            boolean aFirst = false;
            int minLen = Math.min(a.length, b.length);
            for (int i = 0; i < minLen; i++) {
                int ua = a[i] & 0xFF;
                int ub = b[i] & 0xFF;
                if (ua != ub) {
                    aFirst = ua < ub;
                    break;
                }
            }
            if (aFirst) {
                md.update(a);
                md.update(b);
            } else {
                md.update(b);
                md.update(a);
            }
            byte[] digest = md.digest();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 4; i++) {
                if (i > 0) sb.append(" ");
                sb.append(String.format("%02X", digest[i] & 0xFF));
            }
            return sb.toString();
        } catch (Exception e) {
            return "VERIFY";
        }
    }

    private void acquireMulticastLock() {
        try {
            WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wifi != null && multicastLock == null) {
                multicastLock = wifi.createMulticastLock("kdeconnect_m3");
                multicastLock.setReferenceCounted(false);
                multicastLock.acquire();
            }
        } catch (Exception e) {
            Log.w(TAG, "Multicast lock unavailable", e);
        }
    }

    @PluginMethod
    public void startService(PluginCall call) {
        executor.execute(() -> {
            try {
                ensureSslContext();
                if (!running) {
                    running = true;
                    acquireMulticastLock();
                    startTcpServer();
                    startUdpListener();
                }
                sendDiscoveryBroadcast();

                JSObject res = new JSObject();
                res.put("ok", true);
                res.put("deviceId", deviceId);
                res.put("deviceName", deviceName);
                res.put("tcpPort", activeTcpPort);
                call.resolve(res);
            } catch (Exception e) {
                Log.e(TAG, "Failed to start KDE Connect service", e);
                call.reject("Failed to start native KDE Connect: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void getLocalInfo(PluginCall call) {
        JSObject res = new JSObject();
        res.put("deviceId", deviceId);
        res.put("deviceName", deviceName);
        res.put("running", running);
        res.put("tcpPort", activeTcpPort);
        call.resolve(res);
    }

    @PluginMethod
    public void setDeviceName(PluginCall call) {
        String name = call.getString("name", "").trim();
        if (!name.isEmpty()) {
            deviceName = name;
            getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit().putString(KEY_DEVICE_NAME, deviceName).apply();
            executor.execute(this::sendDiscoveryBroadcast);
        }
        JSObject res = new JSObject();
        res.put("deviceName", deviceName);
        call.resolve(res);
    }

    @PluginMethod
    public void refreshDiscovery(PluginCall call) {
        executor.execute(() -> {
            sendDiscoveryBroadcast();
            JSObject res = new JSObject();
            res.put("ok", true);
            call.resolve(res);
        });
    }

    @PluginMethod
    public void addCustomIp(PluginCall call) {
        String ip = call.getString("ip", "").trim();
        if (ip.isEmpty()) {
            call.reject("IP address required");
            return;
        }
        customIps.add(ip);
        saveCustomIps();
        executor.execute(() -> {
            sendIdentityUdpTo(ip);
            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("ip", ip);
            call.resolve(res);
        });
    }

    @PluginMethod
    public void getDevices(PluginCall call) {
        JSArray arr = new JSArray();
        for (JSObject d : knownDevices.values()) {
            arr.put(d);
        }
        JSObject res = new JSObject();
        res.put("devices", arr);
        call.resolve(res);
    }

    private void startTcpServer() throws Exception {
        for (int port = TCP_PORT_MIN; port <= TCP_PORT_MAX; port++) {
            try {
                tcpServerSocket = new ServerSocket(port);
                activeTcpPort = port;
                break;
            } catch (Exception ignored) {
            }
        }
        if (tcpServerSocket == null) {
            throw new Exception("No free TCP port in range 1716-1764");
        }
        executor.execute(() -> {
            while (running && tcpServerSocket != null && !tcpServerSocket.isClosed()) {
                try {
                    Socket raw = tcpServerSocket.accept();
                    executor.execute(() -> handleIncomingTcp(raw));
                } catch (Exception e) {
                    if (running) Log.w(TAG, "TCP accept error", e);
                }
            }
        });
    }

    private void startUdpListener() throws Exception {
        udpSocket = new DatagramSocket(null);
        udpSocket.setReuseAddress(true);
        udpSocket.setBroadcast(true);
        udpSocket.bind(new InetSocketAddress(UDP_PORT));

        executor.execute(() -> {
            byte[] buf = new byte[8192];
            while (running && udpSocket != null && !udpSocket.isClosed()) {
                try {
                    DatagramPacket dp = new DatagramPacket(buf, buf.length);
                    udpSocket.receive(dp);
                    String msg = new String(dp.getData(), dp.getOffset(), dp.getLength(), StandardCharsets.UTF_8).trim();
                    String remoteHost = dp.getAddress().getHostAddress();
                    if (msg.startsWith("{")) {
                        handleUdpIdentity(msg, remoteHost);
                    }
                } catch (Exception e) {
                    if (running) Log.w(TAG, "UDP receive error", e);
                }
            }
        });
    }

    private void sendDiscoveryBroadcast() {
        try {
            byte[] payload = (buildIdentityPacket().toString() + "\n").getBytes(StandardCharsets.UTF_8);
            DatagramSocket sender = new DatagramSocket();
            sender.setBroadcast(true);

            // Global broadcast
            try {
                sender.send(new DatagramPacket(payload, payload.length, InetAddress.getByName("255.255.255.255"), UDP_PORT));
            } catch (Exception ignored) {
            }

            // Interface subnet broadcasts
            Enumeration<NetworkInterface> ifaces = NetworkInterface.getNetworkInterfaces();
            while (ifaces != null && ifaces.hasMoreElements()) {
                NetworkInterface iface = ifaces.nextElement();
                if (!iface.isUp() || iface.isLoopback()) continue;
                for (InterfaceAddress addr : iface.getInterfaceAddresses()) {
                    InetAddress bcast = addr.getBroadcast();
                    if (bcast != null) {
                        try {
                            sender.send(new DatagramPacket(payload, payload.length, bcast, UDP_PORT));
                        } catch (Exception ignored) {
                        }
                    }
                }
            }

            // Custom direct IPs (for networks blocking broadcast)
            for (String ip : new HashSet<>(customIps)) {
                try {
                    sender.send(new DatagramPacket(payload, payload.length, InetAddress.getByName(ip), UDP_PORT));
                } catch (Exception ignored) {
                }
            }
            sender.close();
        } catch (Exception e) {
            Log.w(TAG, "Broadcast error", e);
        }
    }

    private void sendIdentityUdpTo(String host) {
        try {
            byte[] payload = (buildIdentityPacket().toString() + "\n").getBytes(StandardCharsets.UTF_8);
            DatagramSocket sender = new DatagramSocket();
            sender.send(new DatagramPacket(payload, payload.length, InetAddress.getByName(host), UDP_PORT));
            sender.close();
        } catch (Exception e) {
            Log.w(TAG, "Direct UDP identity send failed to " + host, e);
        }
    }

    private void handleUdpIdentity(String raw, String remoteHost) {
        try {
            JSONObject packet = new JSONObject(raw);
            if (!"kdeconnect.identity".equals(packet.optString("type"))) return;
            JSONObject body = packet.optJSONObject("body");
            if (body == null) return;
            String remoteId = body.optString("deviceId");
            if (remoteId.isEmpty() || remoteId.equals(deviceId)) return;
            if (connections.containsKey(remoteId)) return;

            int remoteTcpPort = body.optInt("tcpPort", UDP_PORT);
            executor.execute(() -> connectToPeer(remoteHost, remoteTcpPort, body));
        } catch (Exception e) {
            Log.w(TAG, "Invalid UDP identity packet", e);
        }
    }

    // Per official KDE Connect protocol v7: TCP client sends plaintext identity, then upgrades to TLS SERVER.
    private void connectToPeer(String host, int port, JSONObject remoteIdentity) {
        try {
            Socket raw = new Socket();
            raw.connect(new InetSocketAddress(host, port), 5000);
            OutputStream out = raw.getOutputStream();
            out.write((buildIdentityPacket().toString() + "\n").getBytes(StandardCharsets.UTF_8));
            out.flush();

            SSLSocketFactory factory = sslContext.getSocketFactory();
            SSLSocket ssl = (SSLSocket) factory.createSocket(raw, host, port, true);
            ssl.setUseClientMode(false);
            ssl.setNeedClientAuth(false);
            ssl.setWantClientAuth(true);
            ssl.setSoTimeout(8000);
            ssl.startHandshake();
            ssl.setSoTimeout(0);

            Certificate[] peerCerts = ssl.getSession().getPeerCertificates();
            String vKey = peerCerts.length > 0 ? computeVerificationKey(peerCerts[0]) : "LAN";
            String remoteId = remoteIdentity.optString("deviceId");
            registerAndReadPeer(remoteId, host, remoteIdentity, ssl, vKey);
        } catch (Exception e) {
            Log.w(TAG, "Failed outgoing KDE Connect link to " + host + ":" + port, e);
        }
    }

    // Per official KDE Connect protocol v7: TCP server reads plaintext identity, then upgrades to TLS CLIENT.
    private void handleIncomingTcp(Socket raw) {
        try {
            raw.setSoTimeout(6000);
            BufferedReader reader = new BufferedReader(new InputStreamReader(raw.getInputStream(), StandardCharsets.UTF_8));
            String line = reader.readLine();
            if (line == null || !line.startsWith("{")) {
                raw.close();
                return;
            }
            JSONObject identity = new JSONObject(line);
            JSONObject body = identity.optJSONObject("body");
            if (body == null) {
                raw.close();
                return;
            }
            String remoteId = body.optString("deviceId");
            if (remoteId.isEmpty() || remoteId.equals(deviceId)) {
                raw.close();
                return;
            }

            String host = raw.getInetAddress().getHostAddress();
            SSLSocketFactory factory = sslContext.getSocketFactory();
            SSLSocket ssl = (SSLSocket) factory.createSocket(raw, host, raw.getPort(), true);
            ssl.setUseClientMode(true);
            ssl.startHandshake();
            ssl.setSoTimeout(0);

            Certificate[] peerCerts = ssl.getSession().getPeerCertificates();
            String vKey = peerCerts.length > 0 ? computeVerificationKey(peerCerts[0]) : "LAN";
            registerAndReadPeer(remoteId, host, body, ssl, vKey);
        } catch (Exception e) {
            Log.w(TAG, "Failed incoming KDE Connect TCP link", e);
            try {
                raw.close();
            } catch (Exception ignored) {
            }
        }
    }

    private void registerAndReadPeer(String remoteId, String host, JSONObject identityBody, SSLSocket ssl, String vKey) {
        PeerConnection prev = connections.remove(remoteId);
        if (prev != null) prev.closeQuietly();

        try {
            PeerConnection conn = new PeerConnection(remoteId, host, ssl, vKey);
            connections.put(remoteId, conn);

            String rawType = identityBody.optString("deviceType", "desktop");
            String uiType = "tablet".equals(rawType) ? "tablet"
                    : "phone".equals(rawType) ? "phone"
                    : "laptop";

            JSObject deviceObj = new JSObject();
            deviceObj.put("id", remoteId);
            deviceObj.put("name", identityBody.optString("deviceName", "KDE PC"));
            deviceObj.put("type", uiType);
            deviceObj.put("os", "KDE Connect · Protocol v" + identityBody.optInt("protocolVersion", 7));
            deviceObj.put("paired", pairedIds.contains(remoteId));
            deviceObj.put("reachable", true);
            deviceObj.put("battery", 100);
            deviceObj.put("charging", false);
            deviceObj.put("ip", host);
            deviceObj.put("network", "Local Wi-Fi");
            deviceObj.put("signalStrength", 4);
            deviceObj.put("verificationKey", vKey);
            deviceObj.put("lastSeen", "Now");
            deviceObj.put("kdeVersion", "Native KDE Connect");
            deviceObj.put("muted", false);
            deviceObj.put("locked", false);
            knownDevices.put(remoteId, deviceObj);

            notifyListeners("deviceFound", deviceObj);

            // Immediately request live Fedora state if already paired
            if (pairedIds.contains(remoteId)) {
                requestInitialPeerState(conn);
            }

            BufferedReader reader = new BufferedReader(new InputStreamReader(ssl.getInputStream(), StandardCharsets.UTF_8));
            String line;
            while (running && (line = reader.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                try {
                    JSONObject pkt = new JSONObject(line);
                    handlePacket(conn, pkt);
                } catch (Exception e) {
                    Log.w(TAG, "Malformed packet ignored", e);
                }
            }
        } catch (Exception e) {
            Log.i(TAG, "Peer disconnected: " + remoteId);
        } finally {
            PeerConnection existing = connections.get(remoteId);
            if (existing != null && existing.socket == ssl) {
                connections.remove(remoteId);
                JSObject dev = knownDevices.get(remoteId);
                if (dev != null) dev.put("reachable", false);
                JSObject ev = new JSObject();
                ev.put("id", remoteId);
                notifyListeners("deviceLost", ev);
            }
            try {
                ssl.close();
            } catch (Exception ignored) {
            }
        }
    }

    private void requestInitialPeerState(PeerConnection conn) {
        try {
            sendSimple(conn, "kdeconnect.battery.request", new JSONObject().put("request", true));
            sendSimple(conn, "kdeconnect.mpris.request", new JSONObject().put("requestPlayerList", true));
            sendSimple(conn, "kdeconnect.systemvolume.request", new JSONObject().put("requestSinks", true));
            sendSimple(conn, "kdeconnect.runcommand.request", new JSONObject().put("requestCommandList", true));
            sendSimple(conn, "kdeconnect.lock.request", new JSONObject().put("requestLocked", true));
        } catch (Exception ignored) {
        }
    }

    private void sendSimple(PeerConnection conn, String type, JSONObject body) throws Exception {
        JSONObject pkt = new JSONObject();
        pkt.put("id", System.currentTimeMillis());
        pkt.put("type", type);
        pkt.put("body", body);
        conn.sendPacket(pkt);
    }

    private void handlePacket(PeerConnection conn, JSONObject pkt) {
        String type = pkt.optString("type");
        JSONObject body = pkt.optJSONObject("body");
        if (body == null) body = new JSONObject();

        if ("kdeconnect.pair".equals(type)) {
            boolean wantPair = body.optBoolean("pair", false);
            if (wantPair) {
                if (pairedIds.contains(conn.deviceId)) {
                    // Already accepted on our side
                    requestInitialPeerState(conn);
                } else {
                    JSObject ev = new JSObject();
                    ev.put("deviceId", conn.deviceId);
                    JSObject dev = knownDevices.get(conn.deviceId);
                    ev.put("deviceName", dev != null ? dev.getString("name") : "KDE PC");
                    ev.put("verificationKey", conn.verificationKey);
                    notifyListeners("pairRequest", ev);
                }
            } else {
                pairedIds.remove(conn.deviceId);
                savePairedIds();
                JSObject dev = knownDevices.get(conn.deviceId);
                if (dev != null) dev.put("paired", false);
                JSObject ev = new JSObject();
                ev.put("deviceId", conn.deviceId);
                ev.put("paired", false);
                notifyListeners("pairState", ev);
            }
            return;
        }

        if ("kdeconnect.battery".equals(type)) {
            int charge = body.optInt("currentCharge", -1);
            boolean charging = body.optBoolean("isCharging", false);
            JSObject dev = knownDevices.get(conn.deviceId);
            if (dev != null && charge >= 0) {
                dev.put("battery", charge);
                dev.put("charging", charging);
            }
            JSObject ev = new JSObject();
            ev.put("deviceId", conn.deviceId);
            ev.put("battery", charge);
            ev.put("charging", charging);
            notifyListeners("batteryUpdate", ev);
            return;
        }

        if ("kdeconnect.clipboard".equals(type) || "kdeconnect.clipboard.connect".equals(type)) {
            String content = body.optString("content", "");
            if (!content.isEmpty()) {
                lastClipboardSent = content;
                setLocalClipboardText(content);
                JSObject ev = new JSObject();
                ev.put("deviceId", conn.deviceId);
                JSObject dev = knownDevices.get(conn.deviceId);
                ev.put("source", dev != null ? dev.getString("name") : "Fedora PC");
                ev.put("content", content);
                ev.put("direction", "incoming");
                notifyListeners("clipboardUpdate", ev);
            }
            return;
        }

        if ("kdeconnect.ping".equals(type)) {
            JSObject ev = new JSObject();
            ev.put("deviceId", conn.deviceId);
            ev.put("message", body.optString("message", "Ping!"));
            notifyListeners("pingReceived", ev);
            return;
        }

        if ("kdeconnect.lock".equals(type)) {
            boolean locked = body.optBoolean("isLocked", false);
            JSObject ev = new JSObject();
            ev.put("deviceId", conn.deviceId);
            ev.put("locked", locked);
            notifyListeners("lockUpdate", ev);
            return;
        }

        if ("kdeconnect.mpris".equals(type)) {
            try {
                JSObject ev = JSObject.fromJSONObject(body);
                ev.put("deviceId", conn.deviceId);
                notifyListeners("mprisUpdate", ev);
            } catch (Exception ignored) {
            }
            return;
        }

        if ("kdeconnect.systemvolume".equals(type)) {
            try {
                JSObject ev = JSObject.fromJSONObject(body);
                ev.put("deviceId", conn.deviceId);
                notifyListeners("systemVolumeUpdate", ev);
            } catch (Exception ignored) {
            }
            return;
        }

        if ("kdeconnect.runcommand".equals(type)) {
            try {
                JSObject ev = JSObject.fromJSONObject(body);
                ev.put("deviceId", conn.deviceId);
                notifyListeners("commandsUpdate", ev);
            } catch (Exception ignored) {
            }
            return;
        }

        if ("kdeconnect.notification".equals(type)) {
            JSObject ev = new JSObject();
            ev.put("deviceId", conn.deviceId);
            JSObject dev = knownDevices.get(conn.deviceId);
            ev.put("deviceName", dev != null ? dev.getString("name") : "Fedora PC");
            ev.put("id", body.optString("id", String.valueOf(System.currentTimeMillis())));
            ev.put("app", body.optString("appName", "System"));
            ev.put("title", body.optString("title", body.optString("ticker", "Notification")));
            ev.put("body", body.optString("text", ""));
            ev.put("replyable", body.has("requestReplyId"));
            ev.put("requestReplyId", body.optString("requestReplyId", ""));
            ev.put("isCancel", body.optBoolean("isCancel", false));
            notifyListeners("notificationReceived", ev);
        }
    }

    private void setLocalClipboardText(String text) {
        mainHandler.post(() -> {
            try {
                if (clipboardManager != null) {
                    clipboardManager.setPrimaryClip(ClipData.newPlainText("KDE Connect", text));
                }
            } catch (Exception ignored) {
            }
        });
    }

    private void broadcastClipboardToPaired(String text) {
        executor.execute(() -> {
            for (String id : new HashSet<>(pairedIds)) {
                PeerConnection conn = connections.get(id);
                if (conn != null) {
                    try {
                        sendSimple(conn, "kdeconnect.clipboard", new JSONObject().put("content", text));
                    } catch (Exception ignored) {
                    }
                }
            }
        });
    }

    private PeerConnection requireConnection(String deviceId, PluginCall call) {
        PeerConnection conn = connections.get(deviceId);
        if (conn == null) {
            call.reject("Device is not connected on LAN");
            return null;
        }
        return conn;
    }

    @PluginMethod
    public void sendPair(PluginCall call) {
        String id = call.getString("deviceId", "");
        boolean pair = Boolean.TRUE.equals(call.getBoolean("pair", true));
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.pair", new JSONObject().put("pair", pair));
                if (pair) {
                    pairedIds.add(id);
                    requestInitialPeerState(conn);
                } else {
                    pairedIds.remove(id);
                }
                savePairedIds();
                JSObject dev = knownDevices.get(id);
                if (dev != null) dev.put("paired", pair);
                JSObject ev = new JSObject();
                ev.put("deviceId", id);
                ev.put("paired", pair);
                notifyListeners("pairState", ev);
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendPing(PluginCall call) {
        String id = call.getString("deviceId", "");
        String msg = call.getString("message", "Ping!");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.ping", new JSONObject().put("message", msg));
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void ringDevice(PluginCall call) {
        String id = call.getString("deviceId", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.findmyphone.request", new JSONObject());
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void setLock(PluginCall call) {
        String id = call.getString("deviceId", "");
        boolean locked = Boolean.TRUE.equals(call.getBoolean("locked", true));
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.lock.request", new JSONObject().put("setLocked", locked));
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendClipboard(PluginCall call) {
        String id = call.getString("deviceId", "");
        String content = call.getString("content", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                lastClipboardSent = content;
                sendSimple(conn, "kdeconnect.clipboard", new JSONObject().put("content", content));
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendMousepad(PluginCall call) {
        String id = call.getString("deviceId", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                JSONObject body = new JSONObject();
                if (call.hasOption("dx")) body.put("dx", call.getDouble("dx", 0.0));
                if (call.hasOption("dy")) body.put("dy", call.getDouble("dy", 0.0));
                if (call.getBoolean("singleclick", false)) body.put("singleclick", true);
                if (call.getBoolean("rightclick", false)) body.put("rightclick", true);
                if (call.getBoolean("middleclick", false)) body.put("middleclick", true);
                if (call.getBoolean("scroll", false)) body.put("scroll", true);
                if (call.hasOption("key")) body.put("key", call.getString("key"));
                if (call.hasOption("specialKey")) body.put("specialKey", call.getInt("specialKey", 0));
                if (call.getBoolean("ctrl", false)) body.put("ctrl", true);
                if (call.getBoolean("alt", false)) body.put("alt", true);
                if (call.getBoolean("shift", false)) body.put("shift", true);
                if (call.getBoolean("super", false)) body.put("super", true);
                sendSimple(conn, "kdeconnect.mousepad.request", body);
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendPresenter(PluginCall call) {
        String id = call.getString("deviceId", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                JSONObject body = new JSONObject();
                if (call.getBoolean("stop", false)) {
                    body.put("stop", true);
                } else {
                    body.put("dx", call.getDouble("dx", 0.0));
                    body.put("dy", call.getDouble("dy", 0.0));
                }
                sendSimple(conn, "kdeconnect.presenter", body);
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendMprisAction(PluginCall call) {
        String id = call.getString("deviceId", "");
        String player = call.getString("player", "");
        String action = call.getString("action", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                JSONObject body = new JSONObject();
                if (!player.isEmpty()) body.put("player", player);
                if (call.getBoolean("requestPlayerList", false)) body.put("requestPlayerList", true);
                if (call.getBoolean("requestNowPlaying", false)) body.put("requestNowPlaying", true);
                if (!action.isEmpty()) body.put("action", action);
                if (call.hasOption("setVolume")) body.put("setVolume", call.getInt("setVolume", 50));
                if (call.hasOption("Seek")) body.put("Seek", call.getDouble("Seek", 0.0).longValue());
                if (call.hasOption("SetPosition")) body.put("SetPosition", call.getDouble("SetPosition", 0.0).longValue());
                if (call.hasOption("setShuffle")) body.put("setShuffle", call.getBoolean("setShuffle", false));
                if (call.hasOption("setLoopStatus")) body.put("setLoopStatus", call.getString("setLoopStatus"));
                sendSimple(conn, "kdeconnect.mpris.request", body);
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendSystemVolume(PluginCall call) {
        String id = call.getString("deviceId", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                JSONObject body = new JSONObject();
                if (call.getBoolean("requestSinks", false)) {
                    body.put("requestSinks", true);
                } else {
                    if (call.hasOption("name")) body.put("name", call.getString("name"));
                    if (call.hasOption("volume")) body.put("volume", call.getInt("volume", 50));
                    if (call.hasOption("muted")) body.put("muted", call.getBoolean("muted", false));
                    if (call.hasOption("enabled")) body.put("enabled", call.getBoolean("enabled", true));
                }
                sendSimple(conn, "kdeconnect.systemvolume.request", body);
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void requestCommands(PluginCall call) {
        String id = call.getString("deviceId", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.runcommand.request", new JSONObject().put("requestCommandList", true));
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void runCommand(PluginCall call) {
        String id = call.getString("deviceId", "");
        String key = call.getString("key", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.runcommand.request", new JSONObject().put("key", key));
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void shareUrl(PluginCall call) {
        String id = call.getString("deviceId", "");
        String url = call.getString("url", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                sendSimple(conn, "kdeconnect.share.request", new JSONObject().put("url", url));
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String id = call.getString("deviceId", "");
        String filename = call.getString("filename", "file.bin");
        String base64 = call.getString("base64", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                byte[] fileBytes = Base64.decode(base64, Base64.DEFAULT);
                ServerSocket payloadServer = sslContext.getServerSocketFactory().createServerSocket(0);
                payloadServer.setSoTimeout(30000);
                int payloadPort = payloadServer.getLocalPort();

                JSONObject pkt = new JSONObject();
                pkt.put("id", System.currentTimeMillis());
                pkt.put("type", "kdeconnect.share.request");
                pkt.put("body", new JSONObject().put("filename", filename));
                pkt.put("payloadSize", fileBytes.length);
                pkt.put("payloadTransferInfo", new JSONObject().put("port", payloadPort));
                conn.sendPacket(pkt);

                executor.execute(() -> {
                    try (ServerSocket ss = payloadServer; Socket client = ss.accept()) {
                        OutputStream pos = client.getOutputStream();
                        pos.write(fileBytes);
                        pos.flush();
                    } catch (Exception e) {
                        Log.w(TAG, "Payload transfer error", e);
                    }
                });

                call.resolve(new JSObject().put("ok", true).put("port", payloadPort));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void replyNotification(PluginCall call) {
        String id = call.getString("deviceId", "");
        String replyId = call.getString("requestReplyId", "");
        String message = call.getString("message", "");
        executor.execute(() -> {
            PeerConnection conn = requireConnection(id, call);
            if (conn == null) return;
            try {
                JSONObject body = new JSONObject();
                body.put("requestReplyId", replyId);
                body.put("message", message);
                sendSimple(conn, "kdeconnect.notification.reply", body);
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        running = false;
        try {
            if (udpSocket != null) udpSocket.close();
        } catch (Exception ignored) {
        }
        try {
            if (tcpServerSocket != null) tcpServerSocket.close();
        } catch (Exception ignored) {
        }
        for (PeerConnection c : connections.values()) c.closeQuietly();
        connections.clear();
        try {
            if (multicastLock != null && multicastLock.isHeld()) multicastLock.release();
        } catch (Exception ignored) {
        }
        try {
            if (clipboardManager != null && clipListener != null) {
                clipboardManager.removePrimaryClipChangedListener(clipListener);
            }
        } catch (Exception ignored) {
        }
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
