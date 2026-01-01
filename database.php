<?php
// Database configuration
$host = 'localhost';
$dbname = 'svdianad_tetris_game';
$username = 'svdianad_tetris_game'; // Pas aan naar jouw database gebruiker
$password = '2PhVmhstEpGpZXcLYqwA';     // Pas aan naar jouw database wachtwoord

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die("Database connection failed: " . $e->getMessage());
}

// Create highscores table if it doesn't exist
$createTable = "CREATE TABLE IF NOT EXISTS highscores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    player_name VARCHAR(8) NOT NULL,
    score INT NOT NULL,
    lines_cleared INT NOT NULL,
    date_achieved TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    INDEX idx_score (score DESC)
)";

try {
    $pdo->exec($createTable);
} catch(PDOException $e) {
    error_log("Highscores table creation failed: " . $e->getMessage());
}

// Create visitors table if it doesn't exist
$createVisitorsTable = "CREATE TABLE IF NOT EXISTS visitors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL,
    first_visit TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    page_views INT DEFAULT 1,
    user_agent TEXT,
    UNIQUE KEY unique_ip (ip_address),
    INDEX idx_last_seen (last_seen)
)";

try {
    $pdo->exec($createVisitorsTable);
} catch(PDOException $e) {
    error_log("Visitors table creation failed: " . $e->getMessage());
}
?>