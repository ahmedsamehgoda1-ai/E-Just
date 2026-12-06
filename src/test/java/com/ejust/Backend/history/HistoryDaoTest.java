package com.ejust.Backend.history;

import com.ejust.Backend.user.UserDao;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:historydaotest")
class HistoryDaoTest {

    @Autowired
    private HistoryDao historyDao;

    @Autowired
    private JdbcTemplate jdbc;

    private long userId;
    private long otherUserId;

    @BeforeEach
    void setUp() {
        jdbc.update("DELETE FROM history");
        jdbc.update("DELETE FROM users");

        jdbc.update(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                "owner@test.com", "hash"
        );

        jdbc.update(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                "other@test.com", "hash"
        );

        userId = jdbc.queryForObject(
                "SELECT id FROM users WHERE email = ?",
                Long.class, "owner@test.com"
        );

        otherUserId = jdbc.queryForObject(
                "SELECT id FROM users WHERE email = ?",
                Long.class, "other@test.com"
        );
    }

    @Test
    void findById_existingEntryOwnedByUser_returnsEntry() {
        History inserted = historyDao.insert(
                userId, "HOOKE", Map.of("k", 5)
        );

        History result = historyDao.findById(userId, inserted.id());

        assertNotNull(result);
        assertEquals(inserted.id(), result.id());
        assertEquals("HOOKE", result.simulationCode());
        assertEquals(Map.of("k", 5), result.parameters());
    }

    @Test
    void findById_nonexistentEntry_returnsNull() {
        assertNull(historyDao.findById(userId, 999999L));
    }

    @Test
    void findById_entryOwnedByAnotherUser_returnsNull() {
        History inserted = historyDao.insert(
                otherUserId, "OHM", Map.of("v", 10)
        );

        assertNull(historyDao.findById(userId, inserted.id()));
    }
}