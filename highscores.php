<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'database.php';

// Function to get real IP address
function getRealIpAddr() {
    if (!empty($_SERVER['HTTP_CLIENT_IP'])) {
        return $_SERVER['HTTP_CLIENT_IP'];
    } elseif (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        return $_SERVER['HTTP_X_FORWARDED_FOR'];
    } else {
        return $_SERVER['REMOTE_ADDR'];
    }
}

// Function to validate player name
function validatePlayerName($name) {
    // Remove any HTML/script tags for security
    $name = strip_tags($name);
    // Remove extra whitespace
    $name = trim($name);
    // Limit to 8 characters
    $name = substr($name, 0, 8);
    // Replace empty with default
    if (empty($name)) {
        $name = 'Anoniem';
    }
    return $name;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Get top 5 highscores
    try {
        $stmt = $pdo->prepare("SELECT player_name, score, lines_cleared, date_achieved FROM highscores ORDER BY score DESC LIMIT 5");
        $stmt->execute();
        $highscores = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'highscores' => $highscores
        ]);
    } catch(PDOException $e) {
        echo json_encode([
            'success' => false,
            'error' => 'Database error: ' . $e->getMessage()
        ]);
    }
    
} elseif ($method === 'POST') {
    // Add new highscore
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['player_name']) || !isset($input['score']) || !isset($input['lines'])) {
        echo json_encode([
            'success' => false,
            'error' => 'Missing required fields'
        ]);
        exit;
    }
    
    $playerName = validatePlayerName($input['player_name']);
    $score = (int)$input['score'];
    $lines = (int)$input['lines'];
    $ip = getRealIpAddr();
    
    // Validate score (must be positive)
    if ($score <= 0) {
        echo json_encode([
            'success' => false,
            'error' => 'Invalid score'
        ]);
        exit;
    }
    
    try {
        // Check if this score qualifies for top 5
        $stmt = $pdo->prepare("SELECT COUNT(*) as count, MIN(score) as min_score FROM (SELECT score FROM highscores ORDER BY score DESC LIMIT 5) as top5");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $qualifies = false;
        if ($result['count'] < 5) {
            $qualifies = true; // Less than 5 scores, always qualifies
        } elseif ($score > $result['min_score']) {
            $qualifies = true; // Score is higher than lowest in top 5
        }
        
        if ($qualifies) {
            // Insert new highscore
            $stmt = $pdo->prepare("INSERT INTO highscores (player_name, score, lines_cleared, ip_address) VALUES (?, ?, ?, ?)");
            $stmt->execute([$playerName, $score, $lines, $ip]);
            
            // Remove scores beyond top 10 to keep database clean
            $stmt = $pdo->prepare("DELETE FROM highscores WHERE id NOT IN (SELECT id FROM (SELECT id FROM highscores ORDER BY score DESC LIMIT 10) as top10)");
            $stmt->execute();
            
            // Get updated top 5
            $stmt = $pdo->prepare("SELECT player_name, score, lines_cleared, date_achieved FROM highscores ORDER BY score DESC LIMIT 5");
            $stmt->execute();
            $highscores = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'qualified' => true,
                'message' => 'Gefeliciteerd! Je hebt de top 5 gehaald!',
                'highscores' => $highscores
            ]);
        } else {
            echo json_encode([
                'success' => true,
                'qualified' => false,
                'message' => 'Goede poging! Je score was niet hoog genoeg voor de top 5.',
                'required_score' => $result['min_score'] + 1
            ]);
        }
        
    } catch(PDOException $e) {
        echo json_encode([
            'success' => false,
            'error' => 'Database error: ' . $e->getMessage()
        ]);
    }
    
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}
?>