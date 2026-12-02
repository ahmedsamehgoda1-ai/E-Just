package com.ejust.Backend.user;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:daotest")
class UserDaoTest {

    @Autowired
    private UserDao userDao;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void cleanTable() {
        jdbc.update("DELETE FROM users");
    }

    @Test
    void insert_thenFindByEmail_returnsTheSavedUser() {
        userDao.insert("a@test.com", "hash123");

        User user = userDao.findByEmail("a@test.com");

        assertNotNull(user);
        assertNotNull(user.getId());
        assertEquals("a@test.com", user.getEmail());
        assertEquals("hash123", user.getPasswordHash());
    }

    @Test
    void findByEmail_unknownEmailReturnsNull() {
        assertNull(userDao.findByEmail("nobody@test.com"));
    }

    @Test
    void findByEmail_returnsOnlyTheMatchingUser() {
        userDao.insert("one@test.com", "h1");
        userDao.insert("two@test.com", "h2");

        User user = userDao.findByEmail("two@test.com");

        assertEquals("two@test.com", user.getEmail());
        assertEquals("h2", user.getPasswordHash());
    }

    @Test
    void insert_assignsDifferentIds() {
        userDao.insert("one@test.com", "h1");
        userDao.insert("two@test.com", "h2");

        assertNotEquals(userDao.findByEmail("one@test.com").getId(),
                userDao.findByEmail("two@test.com").getId());
    }

    @Test
    void insert_duplicateEmailIsRejectedByTheDatabase() {
        userDao.insert("dup@test.com", "h1");

        assertThrows(DataIntegrityViolationException.class,
                () -> userDao.insert("dup@test.com", "h2"));
    }

    @Test
    void userRecord_holdsItsValues() {
        User user = new User(1L, "x@test.com", "h");

        assertEquals(1L, user.getId());
        assertEquals("x@test.com", user.getEmail());
        assertEquals("h", user.getPasswordHash());
        assertEquals(new User(1L, "x@test.com", "h"), user);
    }
}