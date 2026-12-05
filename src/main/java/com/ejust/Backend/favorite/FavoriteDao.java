package com.ejust.Backend.favorite;

import com.ejust.Backend.dao.BaseDao;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Reads and writes the favorites table.
 * Every query also checks user_id, so nobody can touch another user's favourites.
 */
@Repository
public class FavoriteDao extends BaseDao {

	public FavoriteDao(JdbcTemplate jdbc) {
		super(jdbc);
	}

	// Create: adding a favourite twice keeps the first one
	public Favorite add(long userId, String simulationCode) {
		try {
			jdbc.update("INSERT INTO favorites (user_id, simulation_code, added_at) VALUES (?, ?, ?)",
					userId, simulationCode, LocalDateTime.now().withNano(0));
		} catch (DuplicateKeyException alreadyThere) {
			// nothing to do, it is already a favourite
		}
		return jdbc.queryForObject("SELECT * FROM favorites WHERE user_id = ? AND simulation_code = ?",
				this::mapRow, userId, simulationCode);
	}

	// Read: newest first
	public List<Favorite> findByUser(long userId) {
		return jdbc.query("SELECT * FROM favorites WHERE user_id = ? ORDER BY added_at DESC, simulation_code",
				this::mapRow, userId);
	}

	// Delete: returns true if a row was deleted
	public boolean delete(long userId, String simulationCode) {
		int rows = jdbc.update("DELETE FROM favorites WHERE user_id = ? AND simulation_code = ?",
				userId, simulationCode);
		return rows > 0;
	}

	private Favorite mapRow(ResultSet rs, int rowNum) throws SQLException {
		return new Favorite(
				rs.getString("simulation_code"),
				rs.getTimestamp("added_at").toLocalDateTime());
	}
}
