package com.els.app.data.local.dao;

import androidx.annotation.NonNull;
import androidx.room.EntityInsertAdapter;
import androidx.room.RoomDatabase;
import androidx.room.util.DBUtil;
import androidx.sqlite.SQLiteStatement;
import com.els.app.data.local.entity.PermissionEntity;
import com.els.app.data.local.entity.RolePermissionCrossRef;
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
public final class PermissionDao_Impl implements PermissionDao {
  private final RoomDatabase __db;

  private final EntityInsertAdapter<PermissionEntity> __insertAdapterOfPermissionEntity;

  private final EntityInsertAdapter<RolePermissionCrossRef> __insertAdapterOfRolePermissionCrossRef;

  public PermissionDao_Impl(@NonNull final RoomDatabase __db) {
    this.__db = __db;
    this.__insertAdapterOfPermissionEntity = new EntityInsertAdapter<PermissionEntity>() {
      @Override
      @NonNull
      protected String createQuery() {
        return "INSERT OR REPLACE INTO `permissions` (`id`,`code`,`name`,`description`,`created_at`) VALUES (nullif(?, 0),?,?,?,?)";
      }

      @Override
      protected void bind(@NonNull final SQLiteStatement statement, final PermissionEntity entity) {
        statement.bindLong(1, entity.getId());
        if (entity.getCode() == null) {
          statement.bindNull(2);
        } else {
          statement.bindText(2, entity.getCode());
        }
        if (entity.getName() == null) {
          statement.bindNull(3);
        } else {
          statement.bindText(3, entity.getName());
        }
        if (entity.getDescription() == null) {
          statement.bindNull(4);
        } else {
          statement.bindText(4, entity.getDescription());
        }
        if (entity.getCreatedAt() == null) {
          statement.bindNull(5);
        } else {
          statement.bindText(5, entity.getCreatedAt());
        }
      }
    };
    this.__insertAdapterOfRolePermissionCrossRef = new EntityInsertAdapter<RolePermissionCrossRef>() {
      @Override
      @NonNull
      protected String createQuery() {
        return "INSERT OR REPLACE INTO `role_permissions` (`roleId`,`permissionId`) VALUES (?,?)";
      }

      @Override
      protected void bind(@NonNull final SQLiteStatement statement,
          final RolePermissionCrossRef entity) {
        statement.bindLong(1, entity.getRoleId());
        statement.bindLong(2, entity.getPermissionId());
      }
    };
  }

  @Override
  public void insertPermissions(final List<PermissionEntity> permissions) {
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      __insertAdapterOfPermissionEntity.insert(_connection, permissions);
      return null;
    });
  }

  @Override
  public void insertRolePermissions(final List<RolePermissionCrossRef> rolePermissions) {
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      __insertAdapterOfRolePermissionCrossRef.insert(_connection, rolePermissions);
      return null;
    });
  }

  @Override
  public List<String> getPermissionCodesByRoleId(final long roleId) {
    final String _sql = "SELECT p.code FROM permissions p JOIN role_permissions rp ON p.id = rp.permissionId WHERE rp.roleId = ?";
    return DBUtil.performBlocking(__db, true, false, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        _stmt.bindLong(_argIndex, roleId);
        final List<String> _result = new ArrayList<String>();
        while (_stmt.step()) {
          final String _item;
          if (_stmt.isNull(0)) {
            _item = null;
          } else {
            _item = _stmt.getText(0);
          }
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
