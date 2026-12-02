package com.ejust.Backend.history;

import com.ejust.Backend.auth.CurrentUser;
import com.ejust.Backend.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The history of the logged-in user (CRUD).
 * POST = create, GET = read, PUT = update, DELETE = delete.
 * We always get the user from the token, never from the request body.
 */
@RestController
@RequestMapping("/history")
public class HistoryController {

	// the simulation codes we agreed on in api.md
	private static final Set<String> CODES = Set.of("HOOKE", "PENDULUM", "PROJECTILE", "OHM", "STRESS_STRAIN", "WAVES");

	public record CreateRequest(@NotBlank String simulationCode, @NotNull Map<String, Object> parameters) {
	}

	public record UpdateRequest(@NotNull Map<String, Object> parameters) {
	}

	private final HistoryDao historyDao;
	private final CurrentUser currentUser;

	public HistoryController(HistoryDao historyDao, CurrentUser currentUser) {
		this.historyDao = historyDao;
		this.currentUser = currentUser;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public HistoryEntry create(@RequestHeader(value = "Authorization", required = false) String header,
							   @Valid @RequestBody CreateRequest req) {
		User user = currentUser.fromHeader(header);
		String code = req.simulationCode().trim().toUpperCase();
		if (!CODES.contains(code)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown simulation code");
		}
		checkNumbers(req.parameters());
		return historyDao.insert(user.getId(), code, req.parameters());
	}

	@GetMapping
	public List<HistoryEntry> list(@RequestHeader(value = "Authorization", required = false) String header,
								   @RequestParam(defaultValue = "10") int limit) {
		User user = currentUser.fromHeader(header);
		if (limit < 1) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "limit must be at least 1");
		}
		return historyDao.findByUser(user.getId(), limit);
	}

	@GetMapping("/last")
	public HistoryEntry last(@RequestHeader(value = "Authorization", required = false) String header) {
		User user = currentUser.fromHeader(header);
		HistoryEntry entry = historyDao.findLast(user.getId());
		if (entry == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No history yet");
		}
		return entry;
	}

	@PutMapping("/{id}")
	public HistoryEntry update(@RequestHeader(value = "Authorization", required = false) String header,
							   @PathVariable long id,
							   @Valid @RequestBody UpdateRequest req) {
		User user = currentUser.fromHeader(header);
		checkNumbers(req.parameters());
		boolean changed = historyDao.updateParameters(user.getId(), id, req.parameters());
		if (!changed) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "History entry not found");
		}
		return historyDao.findById(user.getId(), id);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@RequestHeader(value = "Authorization", required = false) String header,
					   @PathVariable long id) {
		User user = currentUser.fromHeader(header);
		boolean deleted = historyDao.delete(user.getId(), id);
		if (!deleted) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "History entry not found");
		}
	}

	// api.md says the parameters are only numbers
	private void checkNumbers(Map<String, Object> parameters) {
		for (Object value : parameters.values()) {
			if (!(value instanceof Number)) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parameters must be numbers");
			}
		}
	}
}
