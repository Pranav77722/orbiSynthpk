-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-dontwarn com.facebook.**

-keep class com.tencent.mmkv.** { *; }
-dontwarn com.tencent.mmkv.**

-keep class com.mapbox.** { *; }
-keep class org.maplibre.** { *; }
-dontwarn org.maplibre.**

-keep class com.google.android.gms.maps.** { *; }
-keep class com.airbnb.android.react.maps.** { *; }

-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }
-dontwarn okhttp3.**
-dontwarn okio.**

-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.gesturehandler.** { *; }
-dontwarn com.swmansion.reanimated.**
-keep class io.invertase.notifee.** { *; }
-dontwarn io.invertase.notifee.**

-keepattributes *Annotation*
-keepclassmembers class * {
    @com.facebook.react.uimanager.annotations.ReactProp <methods>;
}
