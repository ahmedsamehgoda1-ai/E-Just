package com.ejust.Backend.favorite;

import java.time.LocalDateTime;

/** One simulation the user marked as a favourite. This is also the JSON we send to the frontend. */
public record Favorite(String simulationCode, LocalDateTime addedAt) {
}
