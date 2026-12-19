import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex,
  varchar,
  jsonb,
  numeric,
} from "drizzle-orm/pg-core";

export const todo = pgTable("todo", {
  id: integer("id").primaryKey(),
  text: text("text").notNull(),
  done: boolean("done").default(false).notNull(),
  description: text("description"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  category: varchar("category", { length: 50 }).default("general").notNull(),
  priority: varchar("priority", { length: 20 }).default("medium").notNull(),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").default("user").notNull(),
    city: varchar("city", { length: 100 }).default("Bishkek").notNull(),
    timezone: varchar("timezone", { length: 100 }).default("Asia/Bishkek").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ]
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    legacyTodoId: integer("legacy_todo_id"),
    title: text("title").notNull(),
    description: text("description"),
    category: varchar("category", { length: 50 }).default("general").notNull(),
    priority: varchar("priority", { length: 20 }).default("medium").notNull(),
    dueDate: date("due_date"),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("tasks_legacy_todo_unique").on(table.legacyTodoId),
    index("tasks_user_id_idx").on(table.userId),
  ]
);

export const prayerTimesCache = pgTable(
  "prayer_times_cache",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    city: varchar("city", { length: 100 }).notNull(),
    prayerDate: date("prayer_date").notNull(),
    timings: jsonb("timings").notNull(),
    timezone: varchar("timezone", { length: 100 }).default("Asia/Bishkek").notNull(),
    method: integer("method").default(3).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("prayer_times_city_date_unique").on(table.city, table.prayerDate),
    index("prayer_times_lookup_idx").on(table.city, table.prayerDate),
  ]
);

export const prayers = pgTable(
  "prayers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    prayerDate: date("prayer_date").notNull(),
    prayerName: varchar("prayer_name", { length: 20 }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("prayers_user_date_name_unique").on(
      table.userId,
      table.prayerDate,
      table.prayerName
    ),
    index("prayers_user_date_idx").on(table.userId, table.prayerDate),
  ]
);

export const quranProgress = pgTable(
  "quran_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    surahNumber: integer("surah_number").notNull(),
    surahName: varchar("surah_name", { length: 120 }).notNull(),
    surahNameArabic: varchar("surah_name_arabic", { length: 120 }).notNull(),
    startingAyah: integer("starting_ayah").notNull(),
    endingAyah: integer("ending_ayah").notNull(),
    readingDate: date("reading_date").notNull(),
    notes: text("notes"),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("quran_progress_user_idx").on(table.userId),
    index("quran_progress_user_date_idx").on(table.userId, table.readingDate),
  ]
);

export const dhikrLogs = pgTable(
  "dhikr_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    phraseKey: varchar("phrase_key", { length: 160 }).notNull(),
    arabicText: text("arabic_text").notNull(),
    transliteration: varchar("transliteration", { length: 255 }),
    translation: text("translation"),
    targetCount: integer("target_count").default(33).notNull(),
    count: integer("count").default(0).notNull(),
    logDate: date("log_date").notNull(),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("dhikr_logs_user_date_phrase_unique").on(
      table.userId,
      table.logDate,
      table.phraseKey
    ),
    index("dhikr_logs_user_date_idx").on(table.userId, table.logDate),
  ]
);

export const dhikrCustomEntries = pgTable(
  "dhikr_custom_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    arabicText: text("arabic_text").notNull(),
    transliteration: varchar("transliteration", { length: 255 }),
    translation: text("translation"),
    targetCount: integer("target_count").default(33).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("dhikr_custom_user_idx").on(table.userId)]
);

export const fastingTypeEnum = pgEnum("fasting_type", [
  "ramadan",
  "voluntary",
  "qada",
]);

export const fastingRecords = pgTable(
  "fasting_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fastingDate: date("fasting_date").notNull(),
    fastingType: fastingTypeEnum("fasting_type").default("ramadan").notNull(),
    completed: boolean("completed").default(true).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("fasting_records_user_date_unique").on(
      table.userId,
      table.fastingDate
    ),
    index("fasting_records_user_type_idx").on(table.userId, table.fastingType),
  ]
);

export const deedCategoryEnum = pgEnum("deed_category", [
  "helping",
  "charity",
  "kindness",
  "family",
  "knowledge",
  "worship",
  "other",
]);

export const deeds = pgTable(
  "deeds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: deedCategoryEnum("category").notNull(),
    description: text("description").notNull(),
    notes: text("notes"),
    deedDate: date("deed_date").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("deeds_user_date_idx").on(table.userId, table.deedDate),
    index("deeds_user_category_idx").on(table.userId, table.category),
  ]
);

export const charityEntries = pgTable(
  "charity_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    donationDate: date("donation_date").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("charity_entries_user_date_idx").on(table.userId, table.donationDate),
    index("charity_entries_user_currency_idx").on(table.userId, table.currency),
  ]
);

export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    content: text("content").notNull(),
    entryDate: date("entry_date").notNull(),
    moodTag: varchar("mood_tag", { length: 50 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("journal_entries_user_date_idx").on(table.userId, table.entryDate)]
);

export const learningCategoryEnum = pgEnum("learning_category", [
  "quran",
  "hadith",
  "seerah",
  "history",
  "daily_knowledge",
]);

export const learningMaterials = pgTable(
  "learning_materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    category: learningCategoryEnum("category").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull(),
    content: text("content").notNull(),
    sourceTitle: varchar("source_title", { length: 200 }).notNull(),
    sourceUrl: text("source_url").notNull(),
    published: boolean("published").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("learning_materials_published_category_idx").on(table.published, table.category)]
);

export const lessonCompletions = pgTable(
  "lesson_completions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    materialId: uuid("material_id")
      .notNull()
      .references(() => learningMaterials.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("lesson_completions_user_material_unique").on(table.userId, table.materialId),
    index("lesson_completions_user_idx").on(table.userId),
  ]
);

export const webinars = pgTable(
  "webinars",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull(),
    speaker: varchar("speaker", { length: 160 }).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    timezone: varchar("timezone", { length: 64 }).default("Asia/Bishkek").notNull(),
    registrationUrl: text("registration_url"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("webinars_starts_at_idx").on(table.startsAt)]
);

export const webinarRegistrations = pgTable(
  "webinar_registrations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    webinarId: uuid("webinar_id")
      .notNull()
      .references(() => webinars.id, { onDelete: "cascade" }),
    registeredAt: timestamp("registered_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("webinar_registrations_user_webinar_unique").on(table.userId, table.webinarId),
    index("webinar_registrations_user_idx").on(table.userId),
  ]
);

export const notificationCategoryEnum = pgEnum("notification_category", [
  "prayer",
  "quran",
  "dhikr",
  "fasting",
  "webinar",
  "announcement",
  "system",
]);

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    prayerReminders: boolean("prayer_reminders").default(false).notNull(),
    quranReminders: boolean("quran_reminders").default(false).notNull(),
    dhikrReminders: boolean("dhikr_reminders").default(false).notNull(),
    fastingReminders: boolean("fasting_reminders").default(false).notNull(),
    webinarReminders: boolean("webinar_reminders").default(false).notNull(),
    announcements: boolean("announcements").default(false).notNull(),
    browserNotifications: boolean("browser_notifications").default(false).notNull(),
    dailyReminderTime: varchar("daily_reminder_time", { length: 5 }).default("20:00").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  }
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: notificationCategoryEnum("category").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    link: varchar("link", { length: 255 }),
    dedupeKey: varchar("dedupe_key", { length: 220 }).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("notifications_user_dedupe_unique").on(table.userId, table.dedupeKey),
    index("notifications_user_created_idx").on(table.userId, table.createdAt),
    index("notifications_user_unread_idx").on(table.userId, table.readAt),
  ]
);

export const notificationDeliveries = pgTable(
  "notification_deliveries",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dedupeKey: varchar("dedupe_key", { length: 220 }).notNull(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("notification_deliveries_user_dedupe_unique").on(table.userId, table.dedupeKey),
  ]
);

export const systemAnnouncements = pgTable(
  "system_announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("system_announcements_created_idx").on(table.createdAt)]
);
