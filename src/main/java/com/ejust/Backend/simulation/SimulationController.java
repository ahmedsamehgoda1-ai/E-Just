package com.ejust.Backend.simulation;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** GET /simulations lists the experiments. Anyone can call it, no login needed. */
@RestController
public class SimulationController {

	private final SimulationDao simulationDao;

	public SimulationController(SimulationDao simulationDao) {
		this.simulationDao = simulationDao;
	}

	@GetMapping("/simulations")
	public List<Simulation> list() {
		return simulationDao.findAll();
	}
}
