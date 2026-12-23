package com.aghielaan22.shambo.unlockpet

/**
 * Pure Kotlin models for Unlock Pet.
 * No Android framework imports so [PetEngine] runs directly in JVM unit tests.
 */
enum class PetMood(val label: String) {
    HAPPY("Happy"),
    OKAY("Okay"),
    SAD("Sad"),
    ASLEEP("Asleep")
}

enum class PetStyle(val label: String) {
    CLASSIC("Classic"),
    PIXEL("Pixel")
}

enum class PetGesture(val label: String, val accessibilityLabel: String) {
    PAT("Pat", "Pat pet head"),
    SCRATCH("Scratch", "Scratch pet"),
    TICKLE("Tickle", "Tickle pet belly"),
    CUDDLE("Cuddle", "Cuddle pet"),
    JUMP("Jump", "Make pet jump"),
    HIGH_FIVE("High five", "Give pet a high five")
}

enum class PetIdleBehavior {
    NONE,
    YAWN,
    STRETCH,
    LOOK_AROUND,
    TAIL_WAG
}

enum class PetParticleKind {
    HEART,
    SPARKLE,
    Z
}

enum class ItemRarity(val label: String, val argb: Int) {
    COMMON("Common", 0xFFB0BEC5.toInt()),
    RARE("Rare", 0xFF64B5F6.toInt()),
    EPIC("Epic", 0xFFBA68C8.toInt()),
    LEGENDARY("Legendary", 0xFFFFCA45.toInt())
}

enum class PixelSpecies(val label: String, val favoriteAction: PetGesture) {
    CAT("Cat", PetGesture.SCRATCH),
    BLOB("Blob", PetGesture.TICKLE),
    DRAGON("Dragon", PetGesture.HIGH_FIVE),
    GHOST("Ghost", PetGesture.CUDDLE),
    ROBOT("Robot", PetGesture.HIGH_FIVE),
    DOG("Dog", PetGesture.PAT),
    TIGER("Tiger", PetGesture.SCRATCH),
    PANDA("Panda", PetGesture.CUDDLE),
    BUNNY("Bunny", PetGesture.JUMP),
    FOX("Fox", PetGesture.HIGH_FIVE),
    PENGUIN("Penguin", PetGesture.TICKLE)
}

enum class PetColorOption(val label: String, val argb: Int?) {
    NATURAL("Natural", null),
    THEME("Theme", null),
    MINT("Mint", 0xFF7BF5B5.toInt()),
    PINK("Pink", 0xFFFF8FB8.toInt()),
    BLUE("Blue", 0xFF7CC8FF.toInt()),
    AMBER("Amber", 0xFFFFCA62.toInt())
}

enum class PetAccessory(
    val label: String,
    val priceCoins: Int,
    val rarity: ItemRarity = ItemRarity.COMMON,
    val isStreakReward: Boolean = false,
    val streakRequirement: Int = 0,
    val focusRequirement: Int = 0
) {
    NONE("None", priceCoins = 0, rarity = ItemRarity.COMMON),
    BOW("Bow", priceCoins = 15, rarity = ItemRarity.COMMON),
    FLOWER("Flower", priceCoins = 20, rarity = ItemRarity.COMMON),
    GLASSES("Glasses", priceCoins = 25, rarity = ItemRarity.COMMON),
    CAP("Cap", priceCoins = 35, rarity = ItemRarity.RARE),
    SCARF("Scarf", priceCoins = 45, rarity = ItemRarity.RARE),
    PARTY_HAT("Party Hat", priceCoins = 55, rarity = ItemRarity.RARE),
    SUNGLASSES("Sunglasses", priceCoins = 65, rarity = ItemRarity.EPIC),
    HEADPHONES("Headphones", priceCoins = 85, rarity = ItemRarity.EPIC),
    WIZARD_HAT("Wizard Hat", priceCoins = 0, rarity = ItemRarity.EPIC, focusRequirement = 3),
    CROWN("Crown", priceCoins = 0, rarity = ItemRarity.LEGENDARY, isStreakReward = true, streakRequirement = 7);

    val isMilestoneOnly: Boolean get() = streakRequirement > 0 || focusRequirement > 0
}

enum class PetScene(
    val label: String,
    val priceCoins: Int,
    val rarity: ItemRarity = ItemRarity.COMMON,
    val streakRequirement: Int = 0,
    val focusRequirement: Int = 0
) {
    NONE("None", priceCoins = 0, rarity = ItemRarity.COMMON),
    STARS("Stars", priceCoins = 20, rarity = ItemRarity.COMMON),
    MEADOW("Meadow", priceCoins = 30, rarity = ItemRarity.COMMON),
    ROOM("Room", priceCoins = 40, rarity = ItemRarity.RARE),
    RAINY_WINDOW("Rainy Window", priceCoins = 60, rarity = ItemRarity.RARE),
    BEACH("Beach", priceCoins = 75, rarity = ItemRarity.EPIC),
    SAKURA("Sakura", priceCoins = 95, rarity = ItemRarity.EPIC),
    NIGHT_CITY("Night City", priceCoins = 120, rarity = ItemRarity.LEGENDARY),
    SPACE("Space", priceCoins = 0, rarity = ItemRarity.LEGENDARY, focusRequirement = 5),
    SNOW("Snow", priceCoins = 0, rarity = ItemRarity.LEGENDARY, streakRequirement = 14);

    val isMilestoneOnly: Boolean get() = streakRequirement > 0 || focusRequirement > 0
}

enum class WidgetLayout(val label: String) {
    PET_ONLY("Pet only"),
    CARD("Card"),
    STATS("Stats"),
    SCENE("Scene")
}

enum class WidgetTextColor(val label: String) {
    AUTO("Auto"),
    LIGHT("Light"),
    DARK("Dark"),
    ACCENT("Accent")
}

enum class WidgetTapAction(val label: String) {
    OPEN_PET("Open pet"),
    START_FOCUS("Start focus"),
    PAT("Pat")
}

/** Per-widget-instance studio configuration. */
data class WidgetInstanceConfig(
    val layout: WidgetLayout = WidgetLayout.CARD,
    val showName: Boolean = true,
    val showMood: Boolean = true,
    val showHealth: Boolean = true,
    val showUnlocks: Boolean = true,
    val showStreak: Boolean = false,
    val showCoins: Boolean = false,
    val sceneBackground: PetScene = PetScene.NONE,
    val textColor: WidgetTextColor = WidgetTextColor.AUTO,
    val cornerRadiusDp: Int = 20,
    val opacity: Float = PetSettings.DEFAULT_WIDGET_OPACITY,
    val tapAction: WidgetTapAction = WidgetTapAction.OPEN_PET
) {
    fun sanitized(): WidgetInstanceConfig = copy(
        cornerRadiusDp = cornerRadiusDp.coerceIn(8, 32),
        opacity = opacity.coerceIn(PetSettings.MIN_WIDGET_OPACITY, 1f)
    )
}

enum class DailyQuestId(val title: String, val rewardCoins: Int) {
    COMPLETE_FOCUS("Finish 1 focus session", 10),
    STAY_UNDER_GOAL("Stay within unlock goal", 8),
    SCREEN_OFF_30("Keep screen off 30 min", 6)
}

enum class PhoneEventType {
    KEYGUARD_HIDDEN,
    SCREEN_INTERACTIVE,
    SCREEN_NON_INTERACTIVE
}

data class PhoneEvent(
    val timestampMs: Long,
    val type: PhoneEventType
) {
    /** Stable key used to prevent double-counting events sharing the same timestamp. */
    val dedupKey: String get() = "${timestampMs}:${type.name}"
}

data class DailyPetRecord(
    val dayKey: String,
    val unlocks: Int,
    val goal: Int,
    val health: Int
) {
    val withinGoal: Boolean get() = unlocks <= goal
}

data class PetSettings(
    val petName: String = DEFAULT_PET_NAME,
    val dailyUnlockGoal: Int = DEFAULT_DAILY_UNLOCK_GOAL,
    val sleepStartHour: Int = DEFAULT_SLEEP_START_HOUR,
    val sleepEndHour: Int = DEFAULT_SLEEP_END_HOUR,
    val petStyle: PetStyle = DEFAULT_PET_STYLE,
    val pixelSpecies: PixelSpecies = DEFAULT_PIXEL_SPECIES,
    val petColor: PetColorOption = DEFAULT_PET_COLOR,
    val petAccessory: PetAccessory = DEFAULT_PET_ACCESSORY,
    val petScene: PetScene = DEFAULT_PET_SCENE,
    val widgetOpacity: Float = DEFAULT_WIDGET_OPACITY,
    val notifyAt80Percent: Boolean = false,
    val notifyEveningSummary: Boolean = false,
    val hapticsEnabled: Boolean = true,
    val setupCompleted: Boolean = false
) {
    fun sanitized(): PetSettings = copy(
        petName = petName.trim().ifBlank { DEFAULT_PET_NAME }.take(MAX_PET_NAME_LENGTH),
        dailyUnlockGoal = dailyUnlockGoal.coerceIn(MIN_DAILY_GOAL, MAX_DAILY_GOAL),
        sleepStartHour = sleepStartHour.coerceIn(0, 23),
        sleepEndHour = sleepEndHour.coerceIn(0, 23),
        widgetOpacity = widgetOpacity.coerceIn(MIN_WIDGET_OPACITY, 1f)
    )

    companion object {
        const val DEFAULT_PET_NAME = "Mochi"
        const val DEFAULT_DAILY_UNLOCK_GOAL = 40
        const val DEFAULT_SLEEP_START_HOUR = 23
        const val DEFAULT_SLEEP_END_HOUR = 7
        val DEFAULT_PET_STYLE = PetStyle.CLASSIC
        val DEFAULT_PIXEL_SPECIES = PixelSpecies.CAT
        val DEFAULT_PET_COLOR = PetColorOption.THEME
        val DEFAULT_PET_ACCESSORY = PetAccessory.NONE
        val DEFAULT_PET_SCENE = PetScene.NONE
        const val DEFAULT_WIDGET_OPACITY = 0.78f
        const val MIN_WIDGET_OPACITY = 0.2f
        const val MIN_DAILY_GOAL = 1
        const val MAX_DAILY_GOAL = 500
        const val MAX_PET_NAME_LENGTH = 24
    }
}

data class PetState(
    val health: Int = INITIAL_HEALTH,
    val unlocksToday: Int = 0,
    val screenOffGainToday: Int = 0,
    val mood: PetMood = PetMood.HAPPY,
    val dayKey: String = "",
    val lastProcessedTimestampMs: Long = 0L,
    /** Dedup keys of events already processed exactly at [lastProcessedTimestampMs]. */
    val lastProcessedKeys: Set<String> = emptySet(),
    /** Timestamp of the most recent screen-off event if the screen is currently off. */
    val lastScreenOffAtMs: Long? = null,
    /** Remainder of screen-off duration (< 30 min) carried across refresh intervals. */
    val uncreditedScreenOffMs: Long = 0L,
    val lastUpdatedMs: Long = 0L,
    /** Rolling 30-day history of daily unlocks, goal, and health. */
    val history: List<DailyPetRecord> = emptyList(),
    val bestStreak: Int = 0,
    val crownUnlocked: Boolean = false,
    /** Coins earned from successful Focus sessions (1 coin per 5 min) and daily quests. */
    val coins: Int = 0,
    val ownedAccessories: Set<PetAccessory> = setOf(PetAccessory.NONE),
    val ownedScenes: Set<PetScene> = setOf(PetScene.NONE),
    /** Active focus session timestamps (judged from usage events, survives restarts). */
    val focusStartMs: Long? = null,
    val focusEndMs: Long? = null,
    val focusDurationMin: Int = 0,
    val lastFocusOutcome: String = "",
    /** Daily notification guards so each reminder fires at most once per day. */
    val lastGoal80NotifiedDay: String = "",
    val lastEveningNotifiedDay: String = "",
    /** Lifetime focus completions for milestone-only rewards. */
    val totalFocusSessions: Int = 0,
    /** Daily quest tracking (reset daily, paid at most once per day). */
    val focusCompletedToday: Boolean = false,
    val screenOffMsToday: Long = 0L,
    val claimedQuestsToday: Set<DailyQuestId> = emptySet(),
    val lastWidgetPatMs: Long = 0L
) {
    val isFocusing: Boolean get() = focusStartMs != null && focusEndMs != null

    fun isAccessoryOwned(accessory: PetAccessory): Boolean = when {
        accessory == PetAccessory.NONE -> true
        accessory == PetAccessory.CROWN -> crownUnlocked || bestStreak >= accessory.streakRequirement
        accessory.streakRequirement > 0 -> bestStreak >= accessory.streakRequirement
        accessory.focusRequirement > 0 -> totalFocusSessions >= accessory.focusRequirement
        else -> accessory in ownedAccessories
    }

    fun isSceneOwned(scene: PetScene): Boolean = when {
        scene == PetScene.NONE -> true
        scene.streakRequirement > 0 -> bestStreak >= scene.streakRequirement
        scene.focusRequirement > 0 -> totalFocusSessions >= scene.focusRequirement
        else -> scene in ownedScenes
    }

    companion object {
        const val MIN_HEALTH = 0
        const val MAX_HEALTH = 100
        const val INITIAL_HEALTH = 80
        const val MAX_HISTORY_DAYS = 30
        const val CROWN_STREAK_REQUIREMENT = 7
        const val MINUTES_PER_COIN = 5
        const val PLAY_FATIGUE_THRESHOLD_MS = 60_000L
        const val SCREEN_OFF_QUEST_MS = 30L * 60_000L
        val FOCUS_DURATIONS_MIN = listOf(25, 45, 60)
    }
}

/** Pluralization helper so "1 day" is never rendered as "1 days". */
internal fun formatCount(count: Int, singular: String, plural: String = "${singular}s"): String =
    if (count == 1) "1 $singular" else "$count $plural"
