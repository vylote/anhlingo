package com.els.app.data.local.dao;

import androidx.annotation.NonNull;
import androidx.room.EntityInsertAdapter;
import androidx.room.RoomDatabase;
import androidx.room.util.DBUtil;
import androidx.room.util.SQLiteStatementUtil;
import androidx.sqlite.SQLiteStatement;
import com.els.app.data.local.entity.FlashcardEntity;
import java.lang.Class;
import java.lang.Override;
import java.lang.String;
import java.lang.SuppressWarnings;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import javax.annotation.processing.Generated;

@Generated("androidx.room.RoomProcessor")
@SuppressWarnings({"unchecked", "deprecation", "removal"})
public final class FlashcardDao_Impl implements FlashcardDao {
  private final RoomDatabase __db;

  private final EntityInsertAdapter<FlashcardEntity> __insertAdapterOfFlashcardEntity;

  public FlashcardDao_Impl(@NonNull final RoomDatabase __db) {
    this.__db = __db;
    this.__insertAdapterOfFlashcardEntity = new EntityInsertAdapter<FlashcardEntity>() {
      @Override
      @NonNull
      protected String createQuery() {
        return "INSERT OR REPLACE INTO `flashcards` (`id`,`userId`,`wordId`,`topicId`,`status`,`last_reviewed`) VALUES (nullif(?, 0),?,?,?,?,?)";
      }

      @Override
      protected void bind(@NonNull final SQLiteStatement statement, final FlashcardEntity entity) {
        statement.bindLong(1, entity.getId());
        statement.bindLong(2, entity.getUserId());
        statement.bindLong(3, entity.getWordId());
        statement.bindLong(4, entity.getTopicId());
        if (entity.getStatus() == null) {
          statement.bindNull(5);
        } else {
          statement.bindText(5, entity.getStatus());
        }
        if (entity.getLastReviewed() == null) {
          statement.bindNull(6);
        } else {
          statement.bindText(6, entity.getLastReviewed());
        }
      }
    };
  }

  @Override
  public void insertFlashcards(final List<FlashcardEntity> flashcards) {
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      __insertAdapterOfFlashcardEntity.insert(_connection, flashcards);
      return null;
    });
  }

  @Override
  public List<FlashcardEntity> getFlashcardsByUserId(final long userId) {
    final String _sql = "SELECT * FROM flashcards WHERE userId = ?";
    return DBUtil.performBlocking(__db, true, false, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        _stmt.bindLong(_argIndex, userId);
        final int _columnIndexOfId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "id");
        final int _columnIndexOfUserId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "userId");
        final int _columnIndexOfWordId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "wordId");
        final int _columnIndexOfTopicId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "topicId");
        final int _columnIndexOfStatus = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "status");
        final int _columnIndexOfLastReviewed = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "last_reviewed");
        final List<FlashcardEntity> _result = new ArrayList<FlashcardEntity>();
        while (_stmt.step()) {
          final FlashcardEntity _item;
          final long _tmpId;
          _tmpId = _stmt.getLong(_columnIndexOfId);
          final long _tmpUserId;
          _tmpUserId = _stmt.getLong(_columnIndexOfUserId);
          final long _tmpWordId;
          _tmpWordId = _stmt.getLong(_columnIndexOfWordId);
          final long _tmpTopicId;
          _tmpTopicId = _stmt.getLong(_columnIndexOfTopicId);
          final String _tmpStatus;
          if (_stmt.isNull(_columnIndexOfStatus)) {
            _tmpStatus = null;
          } else {
            _tmpStatus = _stmt.getText(_columnIndexOfStatus);
          }
          final String _tmpLastReviewed;
          if (_stmt.isNull(_columnIndexOfLastReviewed)) {
            _tmpLastReviewed = null;
          } else {
            _tmpLastReviewed = _stmt.getText(_columnIndexOfLastReviewed);
          }
          _item = new FlashcardEntity(_tmpId,_tmpUserId,_tmpWordId,_tmpTopicId,_tmpStatus,_tmpLastReviewed);
          _result.add(_item);
        }
        return _result;
      } finally {
        _stmt.close();
      }
    });
  }

  @Override
  public void updateFlashcardStatus(final long id, final String status, final String lastReviewed) {
    final String _sql = "UPDATE flashcards SET status = ?, last_reviewed = ? WHERE id = ?";
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        if (status == null) {
          _stmt.bindNull(_argIndex);
        } else {
          _stmt.bindText(_argIndex, status);
        }
        _argIndex = 2;
        if (lastReviewed == null) {
          _stmt.bindNull(_argIndex);
        } else {
          _stmt.bindText(_argIndex, lastReviewed);
        }
        _argIndex = 3;
        _stmt.bindLong(_argIndex, id);
        _stmt.step();
        return null;
      } finally {
        _stmt.close();
      }
    });
  }

  @Override
  public void deleteFlashcard(final long id) {
    final String _sql = "DELETE FROM flashcards WHERE id = ?";
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        _stmt.bindLong(_argIndex, id);
        _stmt.step();
        return null;
      } finally {
        _stmt.close();
      }
    });
  }

  @NonNull
  public static List<Class<?>> getRequiredConverters() {
    return Collections.emptyList();
  }
}
