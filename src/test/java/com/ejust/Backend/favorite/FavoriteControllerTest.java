package com.ejust.Backend.favorite;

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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:favoritetest")
@AutoConfigureMockMvc
class FavoriteControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    private String token;

    @BeforeEach
    void cleanTablesAndLogin() throws Exception {
        // deleting users also deletes their favourites
        jdbc.update("DELETE FROM users");
        token = registerAndLogin("owner@test.com");
    }

    private String registerAndLogin(String email) throws Exception {
        String body = "{\"email\":\"" + email + "\",\"password\":\"secret1\"}";
        mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        String response = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    private ResultActions add(String tok, String code) throws Exception {
        return mvc.perform(put("/favorites/" + code).header("Authorization", "Bearer " + tok));
    }

    private ResultActions list(String tok) throws Exception {
        return mvc.perform(get("/favorites").header("Authorization", "Bearer " + tok));
    }

    private ResultActions remove(String tok, String code) throws Exception {
        return mvc.perform(delete("/favorites/" + code).header("Authorization", "Bearer " + tok));
    }

    @Test
    void add_savesTheFavourite() throws Exception {
        add(token, "HOOKE")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.simulationCode").value("HOOKE"))
                .andExpect(jsonPath("$.addedAt").exists());

        list(token).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void add_twiceKeepsOnlyOne() throws Exception {
        add(token, "OHM").andExpect(status().isOk());
        add(token, "ohm").andExpect(status().isOk());

        list(token)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].simulationCode").value("OHM"));
    }

    @Test
    void add_unknownCodeReturns400() throws Exception {
        add(token, "NOPE")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown simulation code"));
    }

    @Test
    void remove_deletesTheFavourite() throws Exception {
        add(token, "WAVES");

        remove(token, "WAVES").andExpect(status().isNoContent());

        list(token).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void remove_notAFavouriteReturns404() throws Exception {
        remove(token, "WAVES")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Favourite not found"));
    }

    @Test
    void everyEndpointNeedsAToken() throws Exception {
        mvc.perform(get("/favorites")).andExpect(status().isUnauthorized());
        mvc.perform(put("/favorites/HOOKE")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/favorites/HOOKE")).andExpect(status().isUnauthorized());
    }

    @Test
    void anotherUserCannotSeeOrRemoveMyFavourites() throws Exception {
        add(token, "HOOKE");
        String otherToken = registerAndLogin("other@test.com");

        list(otherToken).andExpect(jsonPath("$.length()").value(0));
        remove(otherToken, "HOOKE").andExpect(status().isNotFound());

        list(token).andExpect(jsonPath("$.length()").value(1));
    }
}
