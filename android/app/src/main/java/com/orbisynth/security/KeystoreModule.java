package com.orbisynth.security;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;

import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.MessageDigest;

public class KeystoreModule extends ReactContextBaseJavaModule {
  private static final String ANDROID_KEYSTORE = "AndroidKeyStore";

  public KeystoreModule(ReactApplicationContext reactContext) {
    super(reactContext);
  }

  @NonNull
  @Override
  public String getName() {
    return "KeystoreModule";
  }

  @ReactMethod
  public void getOrCreateMMKVKey(String alias, Promise promise) {
    try {
      promise.resolve(resolveKey(alias));
    } catch (Exception exception) {
      promise.reject("E_KEYSTORE", "Failed to derive MMKV key", exception);
    }
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  public String getOrCreateMMKVKeySync(String alias) {
    try {
      return resolveKey(alias);
    } catch (Exception exception) {
      throw new RuntimeException("Failed to get or create keystore key", exception);
    }
  }

  private String resolveKey(String alias) throws Exception {
    KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
    keyStore.load(null);

    if (!keyStore.containsAlias(alias)) {
      KeyPairGenerator keyPairGenerator = KeyPairGenerator.getInstance(
        KeyProperties.KEY_ALGORITHM_RSA,
        ANDROID_KEYSTORE
      );
      keyPairGenerator.initialize(new KeyGenParameterSpec.Builder(
        alias,
        KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_VERIFY
      )
        .setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA512)
        .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
        .setKeySize(2048)
        .setUserAuthenticationRequired(false)
        .build());
      keyPairGenerator.generateKeyPair();
    }

    byte[] publicKeyBytes = keyStore.getCertificate(alias).getPublicKey().getEncoded();
    MessageDigest digest = MessageDigest.getInstance("SHA-256");
    byte[] derived = digest.digest(publicKeyBytes);
    return Base64.encodeToString(derived, Base64.NO_WRAP);
  }
}
