package com.ejust.Backend.auth;

import com.ejust.Backend.user.User;
import com.ejust.Backend.user.UserDao;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Register, login, logout, and GET /me, which tells the frontend who is logged in. */
@RestController
public class AuthController {

	public record RegisterRequest(@NotBlank @Email String email, @NotBlank @Size(min = 6) String password) {
	}

	public record LoginRequest(@NotBlank String email, @NotBlank String password) {
	}

	public record RegisterResponse(Long id, String email) {
	}

	public record LoginResponse(String token, String email) {
	}

	public record MeResponse(Long id, String email) {
	}

	private final UserDao userDao;
	private final TokenStore tokenStore;
	private final CurrentUser currentUser;
	private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

	public AuthController(UserDao userDao, TokenStore tokenStore, CurrentUser currentUser) {
		this.userDao = userDao;
		this.tokenStore = tokenStore;
		this.currentUser = currentUser;
	}

	@PostMapping("/auth/register")
	@ResponseStatus(HttpStatus.CREATED)
	public RegisterResponse register(@Valid @RequestBody RegisterRequest req) {
		String email = req.email().trim().toLowerCase();
		if (userDao.findByEmail(email) != null) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
		}
		userDao.insert(email, encoder.encode(req.password()));
		User user = userDao.findByEmail(email);
		return new RegisterResponse(user.getId(), user.getEmail());
	}

	@PostMapping("/auth/login")
	public LoginResponse login(@Valid @RequestBody LoginRequest req) {
		String email = req.email().trim().toLowerCase();
		User user = userDao.findByEmail(email);
		if (user == null || !encoder.matches(req.password(), user.getPasswordHash())) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
		}
		return new LoginResponse(tokenStore.create(user.getEmail()), user.getEmail());
	}

	@PostMapping("/auth/logout")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void logout(@RequestHeader(value = "Authorization", required = false) String header) {
		currentUser.fromHeader(header); // 401 if the token is missing or unknown
		tokenStore.remove(currentUser.tokenFromHeader(header));
	}

	@GetMapping("/me")
	public MeResponse me(@RequestHeader(value = "Authorization", required = false) String header) {
		User user = currentUser.fromHeader(header);
		return new MeResponse(user.getId(), user.getEmail());
	}
}
