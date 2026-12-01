CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

-- One row each time a user opens a simulation. "parameters" holds the slider values as JSON text.
CREATE TABLE IF NOT EXISTS history (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    simulation_code VARCHAR(50) NOT NULL,
    parameters      VARCHAR(2000) NOT NULL,
    viewed_at       TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
