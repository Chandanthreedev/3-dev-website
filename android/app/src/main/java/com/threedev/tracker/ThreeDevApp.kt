package com.threedev.tracker

import android.app.Application

class ThreeDevApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Initialise the durable Room queue early so the widget can write even
        // before MainActivity is opened.
        QuickDatabase.get(this)
    }
}
