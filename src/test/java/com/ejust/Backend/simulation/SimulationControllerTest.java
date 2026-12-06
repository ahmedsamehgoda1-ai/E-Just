package com.ejust.Backend.simulation;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:simulationtest")
@AutoConfigureMockMvc
class SimulationControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private SimulationDao dao;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void list_returnsAllSixSimulationsWithoutLogin() throws Exception {
        mvc.perform(get("/simulations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].code").value("HOOKE"))
                .andExpect(jsonPath("$[0].name").value("Hooke's Law"))
                .andExpect(jsonPath("$[0].category").value("Mechanics"))
                .andExpect(jsonPath("$[0].description").isNotEmpty())
                .andExpect(jsonPath("$[0].formula").value("F = -kx"));
    }

    @Test
    void formulaSymbolsAreStoredCorrectly() {
        Simulation pendulum = dao.findAll().stream()
                .filter(s -> s.code().equals("PENDULUM"))
                .findFirst()
                .orElseThrow();

        assertEquals("T = 2π√(L/g)", pendulum.formula());
    }

    @Test
    void exists_isTrueOnlyForKnownCodes() {
        assertTrue(dao.exists("OHM"));
        assertFalse(dao.exists("GRAVITY"));
    }

    @Test
    void databaseRejectsHistoryForAnUnknownSimulation() {
        jdbc.update("INSERT INTO users (email, password_hash) VALUES (?, ?)", "fk@test.com", "hash");
        Long userId = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "fk@test.com");

        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "INSERT INTO history (user_id, simulation_code, parameters, viewed_at) "
                        + "VALUES (?, 'GRAVITY', '{}', CURRENT_TIMESTAMP)", userId));
    }
}
