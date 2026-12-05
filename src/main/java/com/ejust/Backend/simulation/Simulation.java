package com.ejust.Backend.simulation;

/** One experiment of the lab. This is also the JSON we send to the frontend. */
public record Simulation(String code, String name, String category, String description, String formula) {
}
