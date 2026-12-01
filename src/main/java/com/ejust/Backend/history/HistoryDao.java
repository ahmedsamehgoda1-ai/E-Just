package com.ejust.Backend.history;

import com.ejust.Backend.dao.BaseDao;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.SimpleJdbcInsert;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Reads and writes the history table.
 * Every query also checks user_id, so nobody can touch another user's entries.
 */
@Repository
public class HistoryDao extends BaseDao {

	private final JsonMapper json;
	private final SimpleJdbcInsert insert;

	public HistoryDao(JdbcTemplate jdbc, JsonMapper json) {
		super(jdbc);
		this.json = json;
		this.insert = new SimpleJdbcInsert(jdbc).withTableName("history").usingGeneratedKeyColumns("id");
	}

	// Create
	public HistoryEntry insert(long userId, String simulationCode, Map<String, Object> parameters) {
		LocalDateTime now = LocalDateTime.now().withNano(0);
		Map<String, Object> row = Map.of(
				"user_id", userId,
				"simulation_code", simulationCode,
				"parameters", json.writeValueAsString(parameters),
				"viewed_at", now);
		long id = insert.executeAndReturnKey(row).longValue();
		return new HistoryEntry(id, simulationCode, parameters, now);
	}

	// Read: newest first
	public List<HistoryEntry> findByUser(long userId, int limit) {
		return jdbc.query("SELECT * FROM history WHERE user_id = ? ORDER BY viewed_at DESC, id DESC LIMIT ?",
				this::mapRow, userId, limit);
	}

	/** Returns null if the user has no history yet. */
	public HistoryEntry findLast(long userId) {
		List<HistoryEntry> entries = findByUser(userId, 1);
		if (entries.isEmpty()) {
			return null;
		}
		return entries.get(0);
	}

	/** Returns null if this user has no entry with this id. */
	public HistoryEntry findById(long userId, long id) {
		List<HistoryEntry> entries = jdbc.query("SELECT * FROM history WHERE id = ? AND user_id = ?",
				this::mapRow, id, userId);
		if (entries.isEmpty()) {
			return null;
		}
		return entries.get(0);
	}

	// Update: returns true if a row was changed
	public boolean updateParameters(long userId, long id, Map<String, Object> parameters) {
		int rows = jdbc.update("UPDATE history SET parameters = ? WHERE id = ? AND user_id = ?",
				json.writeValueAsString(parameters), id, userId);
		return rows > 0;
	}

	// Delete: returns true if a row was deleted
	public boolean delete(long userId, long id) {
		int rows = jdbc.update("DELETE FROM history WHERE id = ? AND user_id = ?", id, userId);
		return rows > 0;
	}

	private HistoryEntry mapRow(ResultSet rs, int rowNum) throws SQLException {
		// the parameters are stored as JSON text, so turn them back into a Map
		Map<String, Object> parameters = json.readValue(rs.getString("parameters"), new TypeReference<>() {
		});
		return new HistoryEntry(
				rs.getLong("id"),
				rs.getString("simulation_code"),
				parameters,
				rs.getTimestamp("viewed_at").toLocalDateTime());
	}
}
