package com.ejust.Backend.favorite;

import com.ejust.Backend.auth.CurrentUser;
import com.ejust.Backend.simulation.SimulationDao;
import com.ejust.Backend.user.User;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * The favourite simulations of the logged-in user.
 * GET = list, PUT = add, DELETE = remove.
 * We always get the user from the token, never from the request.
 */
@RestController
@RequestMapping("/favorites")
public class FavoriteController {

	private final FavoriteDao favoriteDao;
	private final SimulationDao simulationDao;
	private final CurrentUser currentUser;

	public FavoriteController(FavoriteDao favoriteDao, SimulationDao simulationDao, CurrentUser currentUser) {
		this.favoriteDao = favoriteDao;
		this.simulationDao = simulationDao;
		this.currentUser = currentUser;
	}

	@GetMapping
	public List<Favorite> list(@RequestHeader(value = "Authorization", required = false) String header) {
		User user = currentUser.fromHeader(header);
		return favoriteDao.findByUser(user.getId());
	}

	@PutMapping("/{code}")
	public Favorite add(@RequestHeader(value = "Authorization", required = false) String header,
						@PathVariable String code) {
		User user = currentUser.fromHeader(header);
		String simulationCode = code.trim().toUpperCase();
		if (!simulationDao.exists(simulationCode)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown simulation code");
		}
		return favoriteDao.add(user.getId(), simulationCode);
	}

	@DeleteMapping("/{code}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void remove(@RequestHeader(value = "Authorization", required = false) String header,
					   @PathVariable String code) {
		User user = currentUser.fromHeader(header);
		if (!favoriteDao.delete(user.getId(), code.trim().toUpperCase())) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Favourite not found");
		}
	}
}
