package com.els.app.data.local.dao;

import androidx.annotation.NonNull;
import androidx.room.EntityInsertAdapter;
import androidx.room.RoomDatabase;
import androidx.room.util.DBUtil;
import androidx.room.util.SQLiteStatementUtil;
import androidx.sqlite.SQLiteStatement;
import com.els.app.data.local.entity.WordEntity;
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
public final class WordDao_Impl implements WordDao {
  private final RoomDatabase __db;

  private final EntityInsertAdapter<WordEntity> __insertAdapterOfWordEntity;

  public WordDao_Impl(@NonNull final RoomDatabase __db) {
    this.__db = __db;
    this.__insertAdapterOfWordEntity = new EntityInsertAdapter<WordEntity>() {
      @Override
      @NonNull
      protected String createQuery() {
        return "INSERT OR REPLACE INTO `words` (`id`,`word`,`pronunciation`,`part_of_speech`,`definition`,`example_sentence`) VALUES (nullif(?, 0),?,?,?,?,?)";
      }

      @Override
      protected void bind(@NonNull final SQLiteStatement statement, final WordEntity entity) {
        statement.bindLong(1, entity.getId());
        if (entity.getWord() == null) {
          statement.bindNull(2);
        } else {
          statement.bindText(2, entity.getWord());
        }
        if (entity.getPronunciation() == null) {
          statement.bindNull(3);
        } else {
          statement.bindText(3, entity.getPronunciation());
        }
        if (entity.getPartOfSpeech() == null) {
          statement.bindNull(4);
        } else {
          statement.bindText(4, entity.getPartOfSpeech());
        }
        if (entity.getDefinition() == null) {
          statement.bindNull(5);
        } else {
          statement.bindText(5, entity.getDefinition());
        }
        if (entity.getExampleSentence() == null) {
          statement.bindNull(6);
        } else {
          statement.bindText(6, entity.getExampleSentence());
        }
      }
    };
  }

  @Override
  public void insertWords(final List<WordEntity> words) {
    DBUtil.performBlocking(__db, false, true, (_connection) -> {
      __insertAdapterOfWordEntity.insert(_connection, words);
      return null;
    });
  }

  @Override
  public List<WordEntity> searchWords(final String searchQuery) {
    final String _sql = "SELECT * FROM words WHERE word LIKE ? || '%' ORDER BY word ASC LIMIT 50";
    return DBUtil.performBlocking(__db, true, false, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        if (searchQuery == null) {
          _stmt.bindNull(_argIndex);
        } else {
          _stmt.bindText(_argIndex, searchQuery);
        }
        final int _columnIndexOfId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "id");
        final int _columnIndexOfWord = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "word");
        final int _columnIndexOfPronunciation = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "pronunciation");
        final int _columnIndexOfPartOfSpeech = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "part_of_speech");
        final int _columnIndexOfDefinition = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "definition");
        final int _columnIndexOfExampleSentence = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "example_sentence");
        final List<WordEntity> _result = new ArrayList<WordEntity>();
        while (_stmt.step()) {
          final WordEntity _item;
          final long _tmpId;
          _tmpId = _stmt.getLong(_columnIndexOfId);
          final String _tmpWord;
          if (_stmt.isNull(_columnIndexOfWord)) {
            _tmpWord = null;
          } else {
            _tmpWord = _stmt.getText(_columnIndexOfWord);
          }
          final String _tmpPronunciation;
          if (_stmt.isNull(_columnIndexOfPronunciation)) {
            _tmpPronunciation = null;
          } else {
            _tmpPronunciation = _stmt.getText(_columnIndexOfPronunciation);
          }
          final String _tmpPartOfSpeech;
          if (_stmt.isNull(_columnIndexOfPartOfSpeech)) {
            _tmpPartOfSpeech = null;
          } else {
            _tmpPartOfSpeech = _stmt.getText(_columnIndexOfPartOfSpeech);
          }
          final String _tmpDefinition;
          if (_stmt.isNull(_columnIndexOfDefinition)) {
            _tmpDefinition = null;
          } else {
            _tmpDefinition = _stmt.getText(_columnIndexOfDefinition);
          }
          final String _tmpExampleSentence;
          if (_stmt.isNull(_columnIndexOfExampleSentence)) {
            _tmpExampleSentence = null;
          } else {
            _tmpExampleSentence = _stmt.getText(_columnIndexOfExampleSentence);
          }
          _item = new WordEntity(_tmpId,_tmpWord,_tmpPronunciation,_tmpPartOfSpeech,_tmpDefinition,_tmpExampleSentence);
          _result.add(_item);
        }
        return _result;
      } finally {
        _stmt.close();
      }
    });
  }

  @Override
  public WordEntity getWordById(final long id) {
    final String _sql = "SELECT * FROM words WHERE id = ? LIMIT 1";
    return DBUtil.performBlocking(__db, true, false, (_connection) -> {
      final SQLiteStatement _stmt = _connection.prepare(_sql);
      try {
        int _argIndex = 1;
        _stmt.bindLong(_argIndex, id);
        final int _columnIndexOfId = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "id");
        final int _columnIndexOfWord = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "word");
        final int _columnIndexOfPronunciation = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "pronunciation");
        final int _columnIndexOfPartOfSpeech = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "part_of_speech");
        final int _columnIndexOfDefinition = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "definition");
        final int _columnIndexOfExampleSentence = SQLiteStatementUtil.getColumnIndexOrThrow(_stmt, "example_sentence");
        final WordEntity _result;
        if (_stmt.step()) {
          final long _tmpId;
          _tmpId = _stmt.getLong(_columnIndexOfId);
          final String _tmpWord;
          if (_stmt.isNull(_columnIndexOfWord)) {
            _tmpWord = null;
          } else {
            _tmpWord = _stmt.getText(_columnIndexOfWord);
          }
          final String _tmpPronunciation;
          if (_stmt.isNull(_columnIndexOfPronunciation)) {
            _tmpPronunciation = null;
          } else {
            _tmpPronunciation = _stmt.getText(_columnIndexOfPronunciation);
          }
          final String _tmpPartOfSpeech;
          if (_stmt.isNull(_columnIndexOfPartOfSpeech)) {
            _tmpPartOfSpeech = null;
          } else {
            _tmpPartOfSpeech = _stmt.getText(_columnIndexOfPartOfSpeech);
          }
          final String _tmpDefinition;
          if (_stmt.isNull(_columnIndexOfDefinition)) {
            _tmpDefinition = null;
          } else {
            _tmpDefinition = _stmt.getText(_columnIndexOfDefinition);
          }
          final String _tmpExampleSentence;
          if (_stmt.isNull(_columnIndexOfExampleSentence)) {
            _tmpExampleSentence = null;
          } else {
            _tmpExampleSentence = _stmt.getText(_columnIndexOfExampleSentence);
          }
          _result = new WordEntity(_tmpId,_tmpWord,_tmpPronunciation,_tmpPartOfSpeech,_tmpDefinition,_tmpExampleSentence);
        } else {
          _result = null;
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
