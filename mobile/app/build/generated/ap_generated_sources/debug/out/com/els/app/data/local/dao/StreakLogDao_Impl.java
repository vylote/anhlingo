package com.els.app.data.local.dao;

import androidx.annotation.NonNull;
import androidx.room.EntityInsertAdapter;
import androidx.room.RoomDatabase;
import androidx.room.util.DBUtil;
import androidx.room.util.SQLiteStatementUtil;
import androidx.sqlite.SQLiteStatement;
import com.els.app.data.local.entity.StreakLogEntity;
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
public final class StreakLogDao_Impl implements StreakLogDao {
  private final RoomDatabase __db;

  private final EntityInsertAdapter<StreakLogEntity> __insertAdapterOfStreakLogEntity;

  public StreakLogDao_Impl(@NonNull final RoomDatabase __db) {
    this.__db = __db;
    this.__insertAdapterOfStreakLogEntity = new EntityInsertAdapter<StreakLogEntity>() {
      @Override
      @NonNull
      protected String createQuery() {
        return "INSERT OR REPLACE INTO `streak_logs` (`id`,`userId`,`activity_date`,`timezone_offset`) VALUES (nullif(?, 0),?,?,?)";
      }

      @Override
      protected void bind(@NonNull final SQLiteStatement statement, final StreakLogEntity entity) {
        statement.bindLong(1, entity.getId());
        statement.bindLong(2, entity.getUserId());
        if (entity.getActivityDate() == null) {
          statement.bindNull(3);
        } else {
          statement.bindText(3, entity.getActivityDate());
        }
        statement.bindLong(4, entity.getTimezoneOffset());
      }
    };
  }

  @Override
  public void insertStreakLog(final StreakLogEntity log) {
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      __insertAdapterOfStreakLogEntity.insert(_connection, log);
      return null;
    });
  }

  @Override
  public List<StreakLogEntity> getStreakLogsByUserId(final long userId) {
    final String _sql = "SELECT * FROM streak_logs WHERE userId = ? ORDER BY activity_date DESC";
    return DBUtil.performBlocking(__db, true, false, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        _stmt.bindLong(_argIndex, userId);
        final int _columnIndexOfId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "id");
        final int _columnIndexOfUserId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "userId");
        final int _columnIndexOfActivityDate = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "activity_date");
        final int _columnIndexOfTimezoneOffset = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "timezone_offset");
        final List<StreakLogEntity> _result = new ArrayList<StreakLogEntity>();
        while (_stmt.step()) {
          final StreakLogEntity _item;
          final long _tmpId;
          _tmpId = _stmt.getLong(_columnIndexOfId);
          final long _tmpUserId;
          _tmpUserId = _stmt.getLong(_columnIndexOfUserId);
          final String _tmpActivityDate;
          if (_stmt.isNull(_columnIndexOfActivityDate)) {
            _tmpActivityDate = null;
          } else {
            _tmpActivityDate = _stmt.getText(_columnIndexOfActivityDate);
          }
          final int _tmpTimezoneOffset;
          _tmpTimezoneOffset = (int) (_stmt.getLong(_columnIndexOfTimezoneOffset));
          _item = new StreakLogEntity(_tmpId,_tmpUserId,_tmpActivityDate,_tmpTimezoneOffset);
          _result.add(_item);
        }
        return _result;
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
