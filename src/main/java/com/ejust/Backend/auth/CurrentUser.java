package com.ejust.Backend.auth;

import com.ejust.Backend.user.User;
import com.ejust.Backend.user.UserDao;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Finds the logged-in user from the "Authorization: Bearer <token>" header. */
@Component
public class CurrentUser {

	private final TokenStore tokenStore;
	private final UserDao userDao;

	public CurrentUser(TokenStore tokenStore, UserDao userDao) {
		this.tokenStore = tokenStore;
		this.userDao = userDao;
	}

	/** Gives back the token from the header, or throws 401 if the header has none. */
	public String tokenFromHeader(String header) {
		if (header == null || !header.startsWith("Bearer ")) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
		}
		return header.substring("Bearer ".length());
	}

	/** Gives back the user, or throws 401 if there is no valid token. */
	public User fromHeader(String header) {
		String email = tokenStore.findEmail(tokenFromHeader(header));
		if (email == null) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token");
		}
		return userDao.findByEmail(email);
	}
}
