package com.els.app;

import android.app.Application;

import com.els.app.util.ThemeManager;

public class ElsApp extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        ThemeManager.apply(this);
    }
}
