package com.ejust.Backend.history;

import java.time.LocalDateTime;
import java.util.Map;

/** One simulation the user opened. This is also the JSON we send to the frontend. */
public record HistoryEntry(Long id, String simulationCode, Map<String, Object> parameters, LocalDateTime viewedAt) {
}
