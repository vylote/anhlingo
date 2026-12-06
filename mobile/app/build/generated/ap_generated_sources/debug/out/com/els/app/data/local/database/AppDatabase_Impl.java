package com.els.app.data.local.database;

import androidx.annotation.NonNull;
import androidx.room.InvalidationTracker;
import androidx.room.RoomOpenDelegate;
import androidx.room.migration.AutoMigrationSpec;
import androidx.room.migration.Migration;
import androidx.room.util.DBUtil;
import androidx.room.util.TableInfo;
import androidx.sqlite.SQLite;
import androidx.sqlite.SQLiteConnection;
import com.els.app.data.local.dao.FlashcardDao;
import com.els.app.data.local.dao.FlashcardDao_Impl;
import com.els.app.data.local.dao.PermissionDao;
import com.els.app.data.local.dao.PermissionDao_Impl;
import com.els.app.data.local.dao.RoleDao;
import com.els.app.data.local.dao.RoleDao_Impl;
import com.els.app.data.local.dao.StreakLogDao;
import com.els.app.data.local.dao.StreakLogDao_Impl;
import com.els.app.data.local.dao.UserDao;
import com.els.app.data.local.dao.UserDao_Impl;
import com.els.app.data.local.dao.WordDao;
import com.els.app.data.local.dao.WordDao_Impl;
import java.lang.Class;
import java.lang.Override;
import java.lang.String;
import java.lang.SuppressWarnings;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import javax.annotation.processing.Generated;

@Generated("androidx.room.RoomProcessor")
@SuppressWarnings({"unchecked", "deprecation", "removal"})
public final class AppDatabase_Impl extends AppDatabase {
  private volatile UserDao _userDao;

  private volatile PermissionDao _permissionDao;

  private volatile WordDao _wordDao;

  private volatile FlashcardDao _flashcardDao;

  private volatile StreakLogDao _streakLogDao;

  private volatile RoleDao _roleDao;

  @Override
  @NonNull
  protected RoomOpenDelegate createOpenDelegate() {
    final RoomOpenDelegate _openDelegate = new RoomOpenDelegate(1, "fd1254dfa76f15f24d87860c277bb40a", "af0223fce70830f1ea52cf7ad595a48e") {
      @Override
      public void createAllTables(@NonNull final SQLiteConnection connection) {
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `roles` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `code` TEXT NOT NULL, `name` TEXT NOT NULL, `description` TEXT, `created_at` TEXT)");
        SQLite.execSQL(connection, "CREATE UNIQUE INDEX IF NOT EXISTS `index_roles_code` ON `roles` (`code`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `permissions` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `code` TEXT NOT NULL, `name` TEXT NOT NULL, `description` TEXT, `created_at` TEXT)");
        SQLite.execSQL(connection, "CREATE UNIQUE INDEX IF NOT EXISTS `index_permissions_code` ON `permissions` (`code`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `role_permissions` (`roleId` INTEGER NOT NULL, `permissionId` INTEGER NOT NULL, PRIMARY KEY(`roleId`, `permissionId`), FOREIGN KEY(`roleId`) REFERENCES `roles`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE , FOREIGN KEY(`permissionId`) REFERENCES `permissions`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `users` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `username` TEXT NOT NULL, `email` TEXT NOT NULL, `roleId` INTEGER NOT NULL, `created_at` TEXT, FOREIGN KEY(`roleId`) REFERENCES `roles`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE UNIQUE INDEX IF NOT EXISTS `index_users_username` ON `users` (`username`)");
        SQLite.execSQL(connection, "CREATE UNIQUE INDEX IF NOT EXISTS `index_users_email` ON `users` (`email`)");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_users_roleId` ON `users` (`roleId`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `words` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `word` TEXT NOT NULL, `pronunciation` TEXT, `part_of_speech` TEXT, `definition` TEXT NOT NULL, `example_sentence` TEXT)");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_words_word` ON `words` (`word`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `idioms` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `idiom` TEXT NOT NULL, `meaning` TEXT NOT NULL, `example` TEXT)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `topics` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `title` TEXT NOT NULL, `description` TEXT)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `flashcards` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `userId` INTEGER NOT NULL, `wordId` INTEGER NOT NULL, `topicId` INTEGER NOT NULL, `status` TEXT, `last_reviewed` TEXT, FOREIGN KEY(`userId`) REFERENCES `users`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE , FOREIGN KEY(`wordId`) REFERENCES `words`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE , FOREIGN KEY(`topicId`) REFERENCES `topics`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE UNIQUE INDEX IF NOT EXISTS `index_flashcards_userId_wordId` ON `flashcards` (`userId`, `wordId`)");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_flashcards_topicId` ON `flashcards` (`topicId`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `streak_logs` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `userId` INTEGER NOT NULL, `activity_date` TEXT, `timezone_offset` INTEGER NOT NULL, FOREIGN KEY(`userId`) REFERENCES `users`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE UNIQUE INDEX IF NOT EXISTS `index_streak_logs_userId_activity_date` ON `streak_logs` (`userId`, `activity_date`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `exams` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `topicId` INTEGER NOT NULL, `title` TEXT NOT NULL, `duration` INTEGER NOT NULL, `created_at` TEXT, FOREIGN KEY(`topicId`) REFERENCES `topics`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_exams_topicId` ON `exams` (`topicId`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `questions` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `examId` INTEGER NOT NULL, `question_text` TEXT NOT NULL, `option_a` TEXT NOT NULL, `option_b` TEXT NOT NULL, `option_c` TEXT NOT NULL, `option_d` TEXT NOT NULL, `correct_option` INTEGER NOT NULL, FOREIGN KEY(`examId`) REFERENCES `exams`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_questions_examId` ON `questions` (`examId`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS `exam_results` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `userId` INTEGER NOT NULL, `examId` INTEGER NOT NULL, `score` REAL NOT NULL, `time_spent` INTEGER NOT NULL, `submitted_at` TEXT, FOREIGN KEY(`userId`) REFERENCES `users`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE , FOREIGN KEY(`examId`) REFERENCES `exams`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_exam_results_userId` ON `exam_results` (`userId`)");
        SQLite.execSQL(connection, "CREATE INDEX IF NOT EXISTS `index_exam_results_examId` ON `exam_results` (`examId`)");
        SQLite.execSQL(connection, "CREATE TABLE IF NOT EXISTS room_master_table (id INTEGER PRIMARY KEY,identity_hash TEXT)");
        SQLite.execSQL(connection, "INSERT OR REPLACE INTO room_master_table (id,identity_hash) VALUES(42, 'fd1254dfa76f15f24d87860c277bb40a')");
      }

      @Override
      public void dropAllTables(@NonNull final SQLiteConnection connection) {
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `roles`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `permissions`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `role_permissions`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `users`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `words`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `idioms`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `topics`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `flashcards`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `streak_logs`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `exams`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `questions`");
        SQLite.execSQL(connection, "DROP TABLE IF EXISTS `exam_results`");
      }

      @Override
      public void onCreate(@NonNull final SQLiteConnection connection) {
      }

      @Override
      public void onOpen(@NonNull final SQLiteConnection connection) {
        SQLite.execSQL(connection, "PRAGMA foreign_keys = ON");
        internalInitInvalidationTracker(connection);
      }

      @Override
      public void onPreMigrate(@NonNull final SQLiteConnection connection) {
        DBUtil.dropFtsSyncTriggers(connection);
      }

      @Override
      public void onPostMigrate(@NonNull final SQLiteConnection connection) {
      }

      @Override
      @NonNull
      public RoomOpenDelegate.ValidationResult onValidateSchema(
          @NonNull final SQLiteConnection connection) {
        final Map<String, TableInfo.Column> _columnsRoles = new HashMap<String, TableInfo.Column>(5);
        _columnsRoles.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsRoles.put("code", new TableInfo.Column("code", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsRoles.put("name", new TableInfo.Column("name", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsRoles.put("description", new TableInfo.Column("description", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsRoles.put("created_at", new TableInfo.Column("created_at", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysRoles = new HashSet<TableInfo.ForeignKey>(0);
        final Set<TableInfo.Index> _indicesRoles = new HashSet<TableInfo.Index>(1);
        _indicesRoles.add(new TableInfo.Index("index_roles_code", true, Arrays.asList("code"), Arrays.asList("ASC")));
        final TableInfo _infoRoles = new TableInfo("roles", _columnsRoles, _foreignKeysRoles, _indicesRoles);
        final TableInfo _existingRoles = TableInfo.read(connection, "roles");
        if (!_infoRoles.equals(_existingRoles)) {
          return new RoomOpenDelegate.ValidationResult(false, "roles(com.els.app.data.local.entity.RoleEntity).\n"
                  + " Expected:\n" + _infoRoles + "\n"
                  + " Found:\n" + _existingRoles);
        }
        final Map<String, TableInfo.Column> _columnsPermissions = new HashMap<String, TableInfo.Column>(5);
        _columnsPermissions.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsPermissions.put("code", new TableInfo.Column("code", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsPermissions.put("name", new TableInfo.Column("name", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsPermissions.put("description", new TableInfo.Column("description", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsPermissions.put("created_at", new TableInfo.Column("created_at", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysPermissions = new HashSet<TableInfo.ForeignKey>(0);
        final Set<TableInfo.Index> _indicesPermissions = new HashSet<TableInfo.Index>(1);
        _indicesPermissions.add(new TableInfo.Index("index_permissions_code", true, Arrays.asList("code"), Arrays.asList("ASC")));
        final TableInfo _infoPermissions = new TableInfo("permissions", _columnsPermissions, _foreignKeysPermissions, _indicesPermissions);
        final TableInfo _existingPermissions = TableInfo.read(connection, "permissions");
        if (!_infoPermissions.equals(_existingPermissions)) {
          return new RoomOpenDelegate.ValidationResult(false, "permissions(com.els.app.data.local.entity.PermissionEntity).\n"
                  + " Expected:\n" + _infoPermissions + "\n"
                  + " Found:\n" + _existingPermissions);
        }
        final Map<String, TableInfo.Column> _columnsRolePermissions = new HashMap<String, TableInfo.Column>(2);
        _columnsRolePermissions.put("roleId", new TableInfo.Column("roleId", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsRolePermissions.put("permissionId", new TableInfo.Column("permissionId", "INTEGER", true, 2, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysRolePermissions = new HashSet<TableInfo.ForeignKey>(2);
        _foreignKeysRolePermissions.add(new TableInfo.ForeignKey("roles", "CASCADE", "NO ACTION", Arrays.asList("roleId"), Arrays.asList("id")));
        _foreignKeysRolePermissions.add(new TableInfo.ForeignKey("permissions", "CASCADE", "NO ACTION", Arrays.asList("permissionId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesRolePermissions = new HashSet<TableInfo.Index>(0);
        final TableInfo _infoRolePermissions = new TableInfo("role_permissions", _columnsRolePermissions, _foreignKeysRolePermissions, _indicesRolePermissions);
        final TableInfo _existingRolePermissions = TableInfo.read(connection, "role_permissions");
        if (!_infoRolePermissions.equals(_existingRolePermissions)) {
          return new RoomOpenDelegate.ValidationResult(false, "role_permissions(com.els.app.data.local.entity.RolePermissionCrossRef).\n"
                  + " Expected:\n" + _infoRolePermissions + "\n"
                  + " Found:\n" + _existingRolePermissions);
        }
        final Map<String, TableInfo.Column> _columnsUsers = new HashMap<String, TableInfo.Column>(5);
        _columnsUsers.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsUsers.put("username", new TableInfo.Column("username", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsUsers.put("email", new TableInfo.Column("email", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsUsers.put("roleId", new TableInfo.Column("roleId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsUsers.put("created_at", new TableInfo.Column("created_at", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysUsers = new HashSet<TableInfo.ForeignKey>(1);
        _foreignKeysUsers.add(new TableInfo.ForeignKey("roles", "CASCADE", "NO ACTION", Arrays.asList("roleId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesUsers = new HashSet<TableInfo.Index>(3);
        _indicesUsers.add(new TableInfo.Index("index_users_username", true, Arrays.asList("username"), Arrays.asList("ASC")));
        _indicesUsers.add(new TableInfo.Index("index_users_email", true, Arrays.asList("email"), Arrays.asList("ASC")));
        _indicesUsers.add(new TableInfo.Index("index_users_roleId", false, Arrays.asList("roleId"), Arrays.asList("ASC")));
        final TableInfo _infoUsers = new TableInfo("users", _columnsUsers, _foreignKeysUsers, _indicesUsers);
        final TableInfo _existingUsers = TableInfo.read(connection, "users");
        if (!_infoUsers.equals(_existingUsers)) {
          return new RoomOpenDelegate.ValidationResult(false, "users(com.els.app.data.local.entity.UserEntity).\n"
                  + " Expected:\n" + _infoUsers + "\n"
                  + " Found:\n" + _existingUsers);
        }
        final Map<String, TableInfo.Column> _columnsWords = new HashMap<String, TableInfo.Column>(6);
        _columnsWords.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsWords.put("word", new TableInfo.Column("word", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsWords.put("pronunciation", new TableInfo.Column("pronunciation", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsWords.put("part_of_speech", new TableInfo.Column("part_of_speech", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsWords.put("definition", new TableInfo.Column("definition", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsWords.put("example_sentence", new TableInfo.Column("example_sentence", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysWords = new HashSet<TableInfo.ForeignKey>(0);
        final Set<TableInfo.Index> _indicesWords = new HashSet<TableInfo.Index>(1);
        _indicesWords.add(new TableInfo.Index("index_words_word", false, Arrays.asList("word"), Arrays.asList("ASC")));
        final TableInfo _infoWords = new TableInfo("words", _columnsWords, _foreignKeysWords, _indicesWords);
        final TableInfo _existingWords = TableInfo.read(connection, "words");
        if (!_infoWords.equals(_existingWords)) {
          return new RoomOpenDelegate.ValidationResult(false, "words(com.els.app.data.local.entity.WordEntity).\n"
                  + " Expected:\n" + _infoWords + "\n"
                  + " Found:\n" + _existingWords);
        }
        final Map<String, TableInfo.Column> _columnsIdioms = new HashMap<String, TableInfo.Column>(4);
        _columnsIdioms.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsIdioms.put("idiom", new TableInfo.Column("idiom", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsIdioms.put("meaning", new TableInfo.Column("meaning", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsIdioms.put("example", new TableInfo.Column("example", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysIdioms = new HashSet<TableInfo.ForeignKey>(0);
        final Set<TableInfo.Index> _indicesIdioms = new HashSet<TableInfo.Index>(0);
        final TableInfo _infoIdioms = new TableInfo("idioms", _columnsIdioms, _foreignKeysIdioms, _indicesIdioms);
        final TableInfo _existingIdioms = TableInfo.read(connection, "idioms");
        if (!_infoIdioms.equals(_existingIdioms)) {
          return new RoomOpenDelegate.ValidationResult(false, "idioms(com.els.app.data.local.entity.IdiomEntity).\n"
                  + " Expected:\n" + _infoIdioms + "\n"
                  + " Found:\n" + _existingIdioms);
        }
        final Map<String, TableInfo.Column> _columnsTopics = new HashMap<String, TableInfo.Column>(3);
        _columnsTopics.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsTopics.put("title", new TableInfo.Column("title", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsTopics.put("description", new TableInfo.Column("description", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysTopics = new HashSet<TableInfo.ForeignKey>(0);
        final Set<TableInfo.Index> _indicesTopics = new HashSet<TableInfo.Index>(0);
        final TableInfo _infoTopics = new TableInfo("topics", _columnsTopics, _foreignKeysTopics, _indicesTopics);
        final TableInfo _existingTopics = TableInfo.read(connection, "topics");
        if (!_infoTopics.equals(_existingTopics)) {
          return new RoomOpenDelegate.ValidationResult(false, "topics(com.els.app.data.local.entity.TopicEntity).\n"
                  + " Expected:\n" + _infoTopics + "\n"
                  + " Found:\n" + _existingTopics);
        }
        final Map<String, TableInfo.Column> _columnsFlashcards = new HashMap<String, TableInfo.Column>(6);
        _columnsFlashcards.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsFlashcards.put("userId", new TableInfo.Column("userId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsFlashcards.put("wordId", new TableInfo.Column("wordId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsFlashcards.put("topicId", new TableInfo.Column("topicId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsFlashcards.put("status", new TableInfo.Column("status", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsFlashcards.put("last_reviewed", new TableInfo.Column("last_reviewed", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysFlashcards = new HashSet<TableInfo.ForeignKey>(3);
        _foreignKeysFlashcards.add(new TableInfo.ForeignKey("users", "CASCADE", "NO ACTION", Arrays.asList("userId"), Arrays.asList("id")));
        _foreignKeysFlashcards.add(new TableInfo.ForeignKey("words", "CASCADE", "NO ACTION", Arrays.asList("wordId"), Arrays.asList("id")));
        _foreignKeysFlashcards.add(new TableInfo.ForeignKey("topics", "CASCADE", "NO ACTION", Arrays.asList("topicId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesFlashcards = new HashSet<TableInfo.Index>(2);
        _indicesFlashcards.add(new TableInfo.Index("index_flashcards_userId_wordId", true, Arrays.asList("userId", "wordId"), Arrays.asList("ASC", "ASC")));
        _indicesFlashcards.add(new TableInfo.Index("index_flashcards_topicId", false, Arrays.asList("topicId"), Arrays.asList("ASC")));
        final TableInfo _infoFlashcards = new TableInfo("flashcards", _columnsFlashcards, _foreignKeysFlashcards, _indicesFlashcards);
        final TableInfo _existingFlashcards = TableInfo.read(connection, "flashcards");
        if (!_infoFlashcards.equals(_existingFlashcards)) {
          return new RoomOpenDelegate.ValidationResult(false, "flashcards(com.els.app.data.local.entity.FlashcardEntity).\n"
                  + " Expected:\n" + _infoFlashcards + "\n"
                  + " Found:\n" + _existingFlashcards);
        }
        final Map<String, TableInfo.Column> _columnsStreakLogs = new HashMap<String, TableInfo.Column>(4);
        _columnsStreakLogs.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsStreakLogs.put("userId", new TableInfo.Column("userId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsStreakLogs.put("activity_date", new TableInfo.Column("activity_date", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsStreakLogs.put("timezone_offset", new TableInfo.Column("timezone_offset", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysStreakLogs = new HashSet<TableInfo.ForeignKey>(1);
        _foreignKeysStreakLogs.add(new TableInfo.ForeignKey("users", "CASCADE", "NO ACTION", Arrays.asList("userId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesStreakLogs = new HashSet<TableInfo.Index>(1);
        _indicesStreakLogs.add(new TableInfo.Index("index_streak_logs_userId_activity_date", true, Arrays.asList("userId", "activity_date"), Arrays.asList("ASC", "ASC")));
        final TableInfo _infoStreakLogs = new TableInfo("streak_logs", _columnsStreakLogs, _foreignKeysStreakLogs, _indicesStreakLogs);
        final TableInfo _existingStreakLogs = TableInfo.read(connection, "streak_logs");
        if (!_infoStreakLogs.equals(_existingStreakLogs)) {
          return new RoomOpenDelegate.ValidationResult(false, "streak_logs(com.els.app.data.local.entity.StreakLogEntity).\n"
                  + " Expected:\n" + _infoStreakLogs + "\n"
                  + " Found:\n" + _existingStreakLogs);
        }
        final Map<String, TableInfo.Column> _columnsExams = new HashMap<String, TableInfo.Column>(5);
        _columnsExams.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExams.put("topicId", new TableInfo.Column("topicId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExams.put("title", new TableInfo.Column("title", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExams.put("duration", new TableInfo.Column("duration", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExams.put("created_at", new TableInfo.Column("created_at", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysExams = new HashSet<TableInfo.ForeignKey>(1);
        _foreignKeysExams.add(new TableInfo.ForeignKey("topics", "CASCADE", "NO ACTION", Arrays.asList("topicId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesExams = new HashSet<TableInfo.Index>(1);
        _indicesExams.add(new TableInfo.Index("index_exams_topicId", false, Arrays.asList("topicId"), Arrays.asList("ASC")));
        final TableInfo _infoExams = new TableInfo("exams", _columnsExams, _foreignKeysExams, _indicesExams);
        final TableInfo _existingExams = TableInfo.read(connection, "exams");
        if (!_infoExams.equals(_existingExams)) {
          return new RoomOpenDelegate.ValidationResult(false, "exams(com.els.app.data.local.entity.ExamEntity).\n"
                  + " Expected:\n" + _infoExams + "\n"
                  + " Found:\n" + _existingExams);
        }
        final Map<String, TableInfo.Column> _columnsQuestions = new HashMap<String, TableInfo.Column>(8);
        _columnsQuestions.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("examId", new TableInfo.Column("examId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("question_text", new TableInfo.Column("question_text", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("option_a", new TableInfo.Column("option_a", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("option_b", new TableInfo.Column("option_b", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("option_c", new TableInfo.Column("option_c", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("option_d", new TableInfo.Column("option_d", "TEXT", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsQuestions.put("correct_option", new TableInfo.Column("correct_option", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysQuestions = new HashSet<TableInfo.ForeignKey>(1);
        _foreignKeysQuestions.add(new TableInfo.ForeignKey("exams", "CASCADE", "NO ACTION", Arrays.asList("examId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesQuestions = new HashSet<TableInfo.Index>(1);
        _indicesQuestions.add(new TableInfo.Index("index_questions_examId", false, Arrays.asList("examId"), Arrays.asList("ASC")));
        final TableInfo _infoQuestions = new TableInfo("questions", _columnsQuestions, _foreignKeysQuestions, _indicesQuestions);
        final TableInfo _existingQuestions = TableInfo.read(connection, "questions");
        if (!_infoQuestions.equals(_existingQuestions)) {
          return new RoomOpenDelegate.ValidationResult(false, "questions(com.els.app.data.local.entity.QuestionEntity).\n"
                  + " Expected:\n" + _infoQuestions + "\n"
                  + " Found:\n" + _existingQuestions);
        }
        final Map<String, TableInfo.Column> _columnsExamResults = new HashMap<String, TableInfo.Column>(6);
        _columnsExamResults.put("id", new TableInfo.Column("id", "INTEGER", true, 1, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExamResults.put("userId", new TableInfo.Column("userId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExamResults.put("examId", new TableInfo.Column("examId", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExamResults.put("score", new TableInfo.Column("score", "REAL", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExamResults.put("time_spent", new TableInfo.Column("time_spent", "INTEGER", true, 0, null, TableInfo.CREATED_FROM_ENTITY));
        _columnsExamResults.put("submitted_at", new TableInfo.Column("submitted_at", "TEXT", false, 0, null, TableInfo.CREATED_FROM_ENTITY));
        final Set<TableInfo.ForeignKey> _foreignKeysExamResults = new HashSet<TableInfo.ForeignKey>(2);
        _foreignKeysExamResults.add(new TableInfo.ForeignKey("users", "CASCADE", "NO ACTION", Arrays.asList("userId"), Arrays.asList("id")));
        _foreignKeysExamResults.add(new TableInfo.ForeignKey("exams", "CASCADE", "NO ACTION", Arrays.asList("examId"), Arrays.asList("id")));
        final Set<TableInfo.Index> _indicesExamResults = new HashSet<TableInfo.Index>(2);
        _indicesExamResults.add(new TableInfo.Index("index_exam_results_userId", false, Arrays.asList("userId"), Arrays.asList("ASC")));
        _indicesExamResults.add(new TableInfo.Index("index_exam_results_examId", false, Arrays.asList("examId"), Arrays.asList("ASC")));
        final TableInfo _infoExamResults = new TableInfo("exam_results", _columnsExamResults, _foreignKeysExamResults, _indicesExamResults);
        final TableInfo _existingExamResults = TableInfo.read(connection, "exam_results");
        if (!_infoExamResults.equals(_existingExamResults)) {
          return new RoomOpenDelegate.ValidationResult(false, "exam_results(com.els.app.data.local.entity.ExamResultEntity).\n"
                  + " Expected:\n" + _infoExamResults + "\n"
                  + " Found:\n" + _existingExamResults);
        }
        return new RoomOpenDelegate.ValidationResult(true, null);
      }
    };
    return _openDelegate;
  }

  @Override
  @NonNull
  protected InvalidationTracker createInvalidationTracker() {
    final Map<String, String> _shadowTablesMap = new HashMap<String, String>(0);
    final Map<String, Set<String>> _viewTables = new HashMap<String, Set<String>>(0);
    return new InvalidationTracker(this, _shadowTablesMap, _viewTables, "roles", "permissions", "role_permissions", "users", "words", "idioms", "topics", "flashcards", "streak_logs", "exams", "questions", "exam_results");
  }

  @Override
  public void clearAllTables() {
    super.performClear(true, "roles", "permissions", "role_permissions", "users", "words", "idioms", "topics", "flashcards", "streak_logs", "exams", "questions", "exam_results");
  }

  @Override
  @NonNull
  protected Map<Class<?>, List<Class<?>>> getRequiredTypeConverters() {
    final Map<Class<?>, List<Class<?>>> _typeConvertersMap = new HashMap<Class<?>, List<Class<?>>>();
    _typeConvertersMap.put(UserDao.class, UserDao_Impl.getRequiredConverters());
    _typeConvertersMap.put(PermissionDao.class, PermissionDao_Impl.getRequiredConverters());
    _typeConvertersMap.put(WordDao.class, WordDao_Impl.getRequiredConverters());
    _typeConvertersMap.put(FlashcardDao.class, FlashcardDao_Impl.getRequiredConverters());
    _typeConvertersMap.put(StreakLogDao.class, StreakLogDao_Impl.getRequiredConverters());
    _typeConvertersMap.put(RoleDao.class, RoleDao_Impl.getRequiredConverters());
    return _typeConvertersMap;
  }

  @Override
  @NonNull
  public Set<Class<? extends AutoMigrationSpec>> getRequiredAutoMigrationSpecs() {
    final Set<Class<? extends AutoMigrationSpec>> _autoMigrationSpecsSet = new HashSet<Class<? extends AutoMigrationSpec>>();
    return _autoMigrationSpecsSet;
  }

  @Override
  @NonNull
  public List<Migration> getAutoMigrations(
      @NonNull final Map<Class<? extends AutoMigrationSpec>, AutoMigrationSpec> autoMigrationSpecs) {
    final List<Migration> _autoMigrations = new ArrayList<Migration>();
    return _autoMigrations;
  }

  @Override
  public UserDao userDao() {
    if (_userDao != null) {
      return _userDao;
    } else {
      synchronized(this) {
        if(_userDao == null) {
          _userDao = new UserDao_Impl(this);
        }
        return _userDao;
      }
    }
  }

  @Override
  public PermissionDao permissionDao() {
    if (_permissionDao != null) {
      return _permissionDao;
    } else {
      synchronized(this) {
        if(_permissionDao == null) {
          _permissionDao = new PermissionDao_Impl(this);
        }
        return _permissionDao;
      }
    }
  }

  @Override
  public WordDao wordDao() {
    if (_wordDao != null) {
      return _wordDao;
    } else {
      synchronized(this) {
        if(_wordDao == null) {
          _wordDao = new WordDao_Impl(this);
        }
        return _wordDao;
      }
    }
  }

  @Override
  public FlashcardDao flashcardDao() {
    if (_flashcardDao != null) {
      return _flashcardDao;
    } else {
      synchronized(this) {
        if(_flashcardDao == null) {
          _flashcardDao = new FlashcardDao_Impl(this);
        }
        return _flashcardDao;
      }
    }
  }

  @Override
  public StreakLogDao streakLogDao() {
    if (_streakLogDao != null) {
      return _streakLogDao;
    } else {
      synchronized(this) {
        if(_streakLogDao == null) {
          _streakLogDao = new StreakLogDao_Impl(this);
        }
        return _streakLogDao;
      }
    }
  }

  @Override
  public RoleDao roleDao() {
    if (_roleDao != null) {
      return _roleDao;
    } else {
      synchronized(this) {
        if(_roleDao == null) {
          _roleDao = new RoleDao_Impl(this);
        }
        return _roleDao;
      }
    }
  }
}
