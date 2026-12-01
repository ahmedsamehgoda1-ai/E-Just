package com.ejust.Backend.auth;

import com.ejust.Backend.user.User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** GET /me tells the frontend who is logged in. */
@RestController
public class MeController {

	public record MeResponse(Long id, String email) {
	}

	private final CurrentUser currentUser;

	public MeController(CurrentUser currentUser) {
		this.currentUser = currentUser;
	}

	@GetMapping("/me")
	public MeResponse me(@RequestHeader(value = "Authorization", required = false) String header) {
		User user = currentUser.fromHeader(header);
		return new MeResponse(user.getId(), user.getEmail());
	}
}
