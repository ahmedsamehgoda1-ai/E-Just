CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

-- The experiments the lab offers. "code" is the id the frontend and history use.
CREATE TABLE IF NOT EXISTS simulations (
    code        VARCHAR(50) PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    category    VARCHAR(50)  NOT NULL,
    description VARCHAR(500) NOT NULL,
    formula     VARCHAR(100) NOT NULL
);

-- MERGE inserts the row, or updates it if the code already exists, so restarting never duplicates.
MERGE INTO simulations (code, name, category, description, formula) KEY (code) VALUES
    ('HOOKE', 'Hooke''s Law', 'Mechanics', 'Force exerted by a spring is proportional to its extension.', 'F = -kx'),
    ('PENDULUM', 'Simple Pendulum', 'Mechanics', 'Explore how length and gravity set the rhythm of a swinging pendulum.', 'T = 2π√(L/g)'),
    ('PROJECTILE', 'Projectile Motion', 'Mechanics', 'Launch a ball and compare its path as speed and launch angle change.', 'y = v₀t sin θ − ½gt²'),
    ('OHM', 'Ohm''s Law', 'Electricity', 'Build an intuition for voltage, current and resistance in a simple circuit.', 'V = IR'),
    ('STRESS_STRAIN', 'Stress and Strain', 'Materials', 'Stretch a specimen and see how stiffness connects stress to strain.', 'σ = Eε'),
    ('WAVES', 'Waves and Superposition', 'Waves', 'See frequency, wavelength and interference come together on a string.', 'v = fλ');

-- One row each time a user opens a simulation. "parameters" holds the slider values as JSON text.
CREATE TABLE IF NOT EXISTS history (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    simulation_code VARCHAR(50) NOT NULL,
    parameters      VARCHAR(2000) NOT NULL,
    viewed_at       TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Added separately so that a history table created earlier gets the link too.
ALTER TABLE history ADD CONSTRAINT IF NOT EXISTS fk_history_simulation
    FOREIGN KEY (simulation_code) REFERENCES simulations(code);

-- The simulations each user marked as a favourite. The key stops the same one being added twice.
CREATE TABLE IF NOT EXISTS favorites (
    user_id         BIGINT NOT NULL,
    simulation_code VARCHAR(50) NOT NULL,
    added_at        TIMESTAMP NOT NULL,
    PRIMARY KEY (user_id, simulation_code),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (simulation_code) REFERENCES simulations(code)
);
