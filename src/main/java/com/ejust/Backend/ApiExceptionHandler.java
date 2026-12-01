package com.ejust.Backend;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/** Makes every error look like api.md says: { status, error, message }. */
@RestControllerAdvice
public class ApiExceptionHandler {

	// errors we throw ourselves, like 401 or 409
	@ExceptionHandler(ResponseStatusException.class)
	public ResponseEntity<Map<String, Object>> handleStatus(ResponseStatusException ex) {
		return build(HttpStatus.valueOf(ex.getStatusCode().value()), ex.getReason());
	}

	// a request body that fails @Valid
	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
		return build(HttpStatus.BAD_REQUEST, "Invalid input");
	}

	private ResponseEntity<Map<String, Object>> build(HttpStatus status, String message) {
		Map<String, Object> body = Map.of(
				"status", status.value(),
				"error", status.getReasonPhrase(),
				"message", message);
		return ResponseEntity.status(status).body(body);
	}
}
