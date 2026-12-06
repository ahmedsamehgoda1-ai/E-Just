package com.ejust.Backend.auth;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Keeps the login tokens in memory. A token is just a random string that belongs to one email.
 * A token is removed at logout. Tokens are also lost when the server restarts,
 * and they never expire on their own (kept simple on purpose).
 */
@Component
public class TokenStore {

	private final Map<String, String> tokens = new HashMap<>();

	public synchronized String create(String email) {
		String token = UUID.randomUUID().toString();
		tokens.put(token, email);
		return token;
	}

	/** Returns the email that owns this token, or null if we don't know the token. */
	public synchronized String findEmail(String token) {
		return tokens.get(token);
	}

	/** Forgets the token, so it can't be used anymore (logout). */
	public synchronized void remove(String token) {
		tokens.remove(token);
	}
}
