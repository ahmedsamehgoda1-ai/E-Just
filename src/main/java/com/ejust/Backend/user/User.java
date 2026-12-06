package com.ejust.Backend.user;

import java.util.Objects;

/** One row of the users table. */
public class User {

	private final Long id;
	private final String email;
	private final String passwordHash;

	public User(Long id, String email, String passwordHash) {
		this.id = id;
		this.email = email;
		this.passwordHash = passwordHash;
	}

	public Long getId() {
		return id;
	}

	public String getEmail() {
		return email;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	@Override
	public boolean equals(Object o) {
		if (this == o) {
			return true;
		}
		if (!(o instanceof User other)) {
			return false;
		}
		return Objects.equals(id, other.id)
				&& Objects.equals(email, other.email)
				&& Objects.equals(passwordHash, other.passwordHash);
	}

	@Override
	public int hashCode() {
		return Objects.hash(id, email, passwordHash);
	}
}
