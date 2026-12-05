package com.ejust.Backend.simulation;

import com.ejust.Backend.dao.BaseDao;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

/** Reads the simulations table. Gets jdbc from BaseDao. */
@Repository
public class SimulationDao extends BaseDao {

	public SimulationDao(JdbcTemplate jdbc) {
		super(jdbc);
	}

	public List<Simulation> findAll() {
		return jdbc.query("SELECT * FROM simulations ORDER BY code", this::mapRow);
	}

	public boolean exists(String code) {
		Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM simulations WHERE code = ?", Integer.class, code);
		return count != null && count > 0;
	}

	private Simulation mapRow(ResultSet rs, int rowNum) throws SQLException {
		return new Simulation(
				rs.getString("code"),
				rs.getString("name"),
				rs.getString("category"),
				rs.getString("description"),
				rs.getString("formula"));
	}
}
