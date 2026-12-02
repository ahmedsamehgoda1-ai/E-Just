package com.ejust.Backend.history;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:historytest")
@AutoConfigureMockMvc
class HistoryControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    private String token;

    @BeforeEach
    void cleanTablesAndLogin() throws Exception {
        // history has a foreign key to users, so it must be emptied first
        jdbc.update("DELETE FROM history");
        jdbc.update("DELETE FROM users");
        token = registerAndLogin("owner@test.com");
    }

    // ---------- helpers ----------

    /** Registers a user, logs in, and returns the token. */
    private String registerAndLogin(String email) throws Exception {
        String body = "{\"email\":\"" + email + "\",\"password\":\"secret1\"}";
        mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        String response = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    private ResultActions create(String tok, String json) throws Exception {
        return mvc.perform(post("/history")
                .header("Authorization", "Bearer " + tok)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private long createEntry(String tok, String code) throws Exception {
        String response = create(tok, "{\"simulationCode\":\"" + code + "\",\"parameters\":{\"k\":5}}")
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    private ResultActions update(String tok, long id, String json) throws Exception {
        return mvc.perform(put("/history/" + id)
                .header("Authorization", "Bearer " + tok)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions authGet(String tok, String url) throws Exception {
        return mvc.perform(get(url).header("Authorization", "Bearer " + tok));
    }

    private ResultActions authDelete(String tok, long id) throws Exception {
        return mvc.perform(delete("/history/" + id).header("Authorization", "Bearer " + tok));
    }

    // ---------- create ----------

    @Test
    void create_validEntryReturns201WithTheSavedEntry() throws Exception {
        create(token, "{\"simulationCode\":\"HOOKE\",\"parameters\":{\"k\":5.5,\"mass\":2}}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.simulationCode").value("HOOKE"))
                .andExpect(jsonPath("$.parameters.k").value(5.5))
                .andExpect(jsonPath("$.parameters.mass").value(2))
                .andExpect(jsonPath("$.viewedAt").exists());
    }

    @Test
    void create_lowercaseCodeIsStoredInUpperCase() throws Exception {
        create(token, "{\"simulationCode\":\" ohm \",\"parameters\":{\"v\":9}}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.simulationCode").value("OHM"));
    }

    @Test
    void create_acceptsEverySimulationCodeTheFrontendHas() throws Exception {
        for (String code : new String[]{"HOOKE", "PENDULUM", "PROJECTILE", "OHM", "STRESS_STRAIN", "WAVES"}) {
            create(token, "{\"simulationCode\":\"" + code + "\",\"parameters\":{\"x\":1}}")
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.simulationCode").value(code));
        }
    }

    @Test
    void create_unknownCodeReturns400() throws Exception {
        create(token, "{\"simulationCode\":\"NOPE\",\"parameters\":{\"k\":1}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown simulation code"));
    }

    @Test
    void create_nonNumericParameterReturns400() throws Exception {
        create(token, "{\"simulationCode\":\"HOOKE\",\"parameters\":{\"k\":\"heavy\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Parameters must be numbers"));
    }

    @Test
    void create_blankCodeReturns400() throws Exception {
        create(token, "{\"simulationCode\":\"\",\"parameters\":{\"k\":1}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid input"));
    }

    @Test
    void create_missingParametersReturns400() throws Exception {
        create(token, "{\"simulationCode\":\"HOOKE\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_withoutTokenReturns401() throws Exception {
        mvc.perform(post("/history")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"simulationCode\":\"HOOKE\",\"parameters\":{\"k\":1}}"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- list ----------

    @Test
    void list_returnsNewestFirst() throws Exception {
        createEntry(token, "HOOKE");
        createEntry(token, "PENDULUM");
        createEntry(token, "OHM");

        authGet(token, "/history")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].simulationCode").value("OHM"))
                .andExpect(jsonPath("$[1].simulationCode").value("PENDULUM"))
                .andExpect(jsonPath("$[2].simulationCode").value("HOOKE"));
    }

    @Test
    void list_respectsTheLimit() throws Exception {
        createEntry(token, "HOOKE");
        createEntry(token, "PENDULUM");
        createEntry(token, "OHM");

        authGet(token, "/history?limit=2")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].simulationCode").value("OHM"));
    }

    @Test
    void list_emptyHistoryReturnsEmptyArray() throws Exception {
        authGet(token, "/history")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void list_limitBelowOneReturns400() throws Exception {
        authGet(token, "/history?limit=0")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("limit must be at least 1"));
    }

    @Test
    void list_withoutTokenReturns401() throws Exception {
        mvc.perform(get("/history")).andExpect(status().isUnauthorized());
    }

    // ---------- last ----------

    @Test
    void last_returnsTheMostRecentEntry() throws Exception {
        createEntry(token, "HOOKE");
        createEntry(token, "PROJECTILE");

        authGet(token, "/history/last")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.simulationCode").value("PROJECTILE"));
    }

    @Test
    void last_withNoHistoryReturns404() throws Exception {
        authGet(token, "/history/last")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("No history yet"));
    }

    // ---------- update ----------

    @Test
    void update_changesTheParametersAndReturnsTheEntry() throws Exception {
        long id = createEntry(token, "HOOKE");

        update(token, id, "{\"parameters\":{\"k\":99}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.parameters.k").value(99));

        // and it is really stored
        authGet(token, "/history/last")
                .andExpect(jsonPath("$.parameters.k").value(99));
    }

    @Test
    void update_unknownIdReturns404() throws Exception {
        update(token, 987654, "{\"parameters\":{\"k\":1}}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("History entry not found"));
    }

    @Test
    void update_nonNumericParameterReturns400() throws Exception {
        long id = createEntry(token, "HOOKE");

        update(token, id, "{\"parameters\":{\"k\":\"x\"}}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void update_missingParametersReturns400() throws Exception {
        long id = createEntry(token, "HOOKE");

        update(token, id, "{}").andExpect(status().isBadRequest());
    }

    // ---------- delete ----------

    @Test
    void delete_removesTheEntryAndReturns204() throws Exception {
        long id = createEntry(token, "HOOKE");

        authDelete(token, id).andExpect(status().isNoContent());

        authGet(token, "/history/last").andExpect(status().isNotFound());
    }

    @Test
    void delete_unknownIdReturns404() throws Exception {
        authDelete(token, 987654)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("History entry not found"));
    }

    // ---------- one user cannot touch another user's entries ----------

    @Test
    void anotherUserCannotSeeUpdateOrDeleteMyEntries() throws Exception {
        long id = createEntry(token, "HOOKE");
        String otherToken = registerAndLogin("other@test.com");

        // the other user sees an empty history
        authGet(otherToken, "/history")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        authGet(otherToken, "/history/last").andExpect(status().isNotFound());

        // and cannot change or delete my entry
        update(otherToken, id, "{\"parameters\":{\"k\":1}}").andExpect(status().isNotFound());
        authDelete(otherToken, id).andExpect(status().isNotFound());

        // my entry is untouched
        authGet(token, "/history/last")
                .andExpect(jsonPath("$.parameters.k").value(5));
    }

    // ---------- the entry record ----------

    @Test
    void historyEntry_holdsItsValues() {
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        HistoryEntry entry = new HistoryEntry(1L, "OHM", java.util.Map.of("v", 5), now);

        assertEquals(1L, entry.id());
        assertEquals("OHM", entry.simulationCode());
        assertEquals(java.util.Map.of("v", 5), entry.parameters());
        assertEquals(now, entry.viewedAt());
    }
}
