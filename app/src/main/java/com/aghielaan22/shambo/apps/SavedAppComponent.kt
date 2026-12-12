package com.aghielaan22.shambo.apps

import com.aghielaan22.shambo.cards.LABEL_PACKAGE

internal fun List<LauncherApp>.resolveSavedComponent(component: String): LauncherApp? =
    firstOrNull { it.component == component }
        ?: if (component == "$LABEL_PACKAGE/$LABEL_PACKAGE.MainActivity" ||
            component.startsWith("$LABEL_PACKAGE/$LABEL_PACKAGE.Launcher")
        ) singleOrNull { it.packageName == LABEL_PACKAGE } else null
