package com.ejust.Backend.user;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class UserTest {

    private final User user = new User(1L, "a@test.com", "hash");

    @Test
    void equals_sameObjectIsEqual() {
        assertTrue(user.equals(user));
    }

    @Test
    void equals_sameValuesAreEqual() {
        assertEquals(user, new User(1L, "a@test.com", "hash"));
    }

    @Test
    void equals_differentIdIsNotEqual() {
        assertNotEquals(user, new User(2L, "a@test.com", "hash"));
    }

    @Test
    void equals_differentEmailIsNotEqual() {
        assertNotEquals(user, new User(1L, "b@test.com", "hash"));
    }

    @Test
    void equals_differentPasswordHashIsNotEqual() {
        assertNotEquals(user, new User(1L, "a@test.com", "other"));
    }

    @Test
    void equals_nullIsNotEqual() {
        assertFalse(user.equals(null));
    }

    @Test
    void equals_otherTypeIsNotEqual() {
        assertFalse(user.equals("a@test.com"));
    }

    @Test
    void hashCode_isTheSameForEqualUsers() {
        assertEquals(user.hashCode(), new User(1L, "a@test.com", "hash").hashCode());
    }
}