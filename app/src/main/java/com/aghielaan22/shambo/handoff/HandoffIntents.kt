package com.aghielaan22.shambo.handoff

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.CalendarContract
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset

internal data class EventTiming(val startMillis: Long, val endMillis: Long?, val allDay: Boolean)

internal fun eventTiming(date: LocalDate, time: LocalTime?, allDay: Boolean, zone: ZoneId): EventTiming? {
    if (allDay) {
        val start = date.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        val end = date.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        return EventTiming(start, end, true)
    }
    val local = date.atTime(time ?: return null)
    val offset = zone.rules.getValidOffsets(local).singleOrNull() ?: return null
    return EventTiming(local.toInstant(offset).toEpochMilli(), null, false)
}

internal fun openCalendarDraft(context: Context, title: String, location: String, timing: EventTiming): Boolean {
    val draft = Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI).apply {
        putExtra(CalendarContract.Events.TITLE, title)
        putExtra(CalendarContract.Events.EVENT_LOCATION, location)
        putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, timing.startMillis)
        putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, timing.allDay)
        timing.endMillis?.let { putExtra(CalendarContract.EXTRA_EVENT_END_TIME, it) }
    }
    return launchHandoff(context, draft)
}

internal fun openDirections(context: Context, destination: String): Boolean {
    val directions = Uri.Builder()
        .scheme("https").authority("www.google.com").path("/maps/dir/")
        .appendQueryParameter("api", "1")
        .appendQueryParameter("destination", destination)
        .build()
    return launchHandoff(context, Intent(Intent.ACTION_VIEW, directions))
}

private fun launchHandoff(context: Context, intent: Intent): Boolean = try {
    context.startActivity(intent)
    true
} catch (_: ActivityNotFoundException) {
    false
} catch (_: SecurityException) {
    false
}
