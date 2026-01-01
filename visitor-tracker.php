<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'database.php';

$onlineTimeout = 300;

function getRealIpAddr() {
    if (!empty($_SERVER['HTTP_CLIENT_IP'])) {
        return $_SERVER['HTTP_CLIENT_IP'];
    } elseif (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        return $_SERVER['HTTP_X_FORWARDED_FOR'];
    } else {
        return $_SERVER['REMOTE_ADDR'];
    }
}

function cleanOldVisitors($pdo, $timeout) {
    // Geen cleanup meer - alle bezoekers worden permanent bewaard
    // Dit zorgt ervoor dat de totaal telling altijd accuraat blijft
    // De 'online' telling gebruikt nog steeds de timeout voor recente activiteit
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $ip = getRealIpAddr();
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown';
    
    try {
        // Geen cleanup meer nodig - alle bezoekers worden permanent bewaard
        
        $stmt = $pdo->prepare("SELECT id, page_views FROM visitors WHERE ip_address = ?");
        $stmt->execute([$ip]);
        $visitor = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($visitor) {
            $newPageViews = $visitor['page_views'] + 1;
            $stmt = $pdo->prepare("UPDATE visitors SET last_seen = NOW(), page_views = ?, user_agent = ? WHERE ip_address = ?");
            $stmt->execute([$newPageViews, $userAgent, $ip]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO visitors (ip_address, user_agent) VALUES (?, ?)");
            $stmt->execute([$ip, $userAgent]);
        }
        
        $stmt = $pdo->prepare("SELECT COUNT(*) as online_count FROM visitors WHERE last_seen >= DATE_SUB(NOW(), INTERVAL ? SECOND)");
        $stmt->execute([$onlineTimeout]);
        $onlineCount = $stmt->fetch(PDO::FETCH_ASSOC)['online_count'];
        
        $stmt = $pdo->prepare("SELECT COUNT(DISTINCT ip_address) as total_visits FROM visitors");
        $stmt->execute();
        $totalVisits = $stmt->fetch(PDO::FETCH_ASSOC)['total_visits'];
        
        echo json_encode([
            'success' => true,
            'online_visitors' => (int)$onlineCount,
            'total_visits' => (int)$totalVisits,
            'your_ip' => $ip
        ]);
        
    } catch(PDOException $e) {
        echo json_encode([
            'success' => false,
            'error' => 'Database error: ' . $e->getMessage()
        ]);
    }
    
} elseif ($method === 'GET') {
    try {
        // Geen cleanup bij GET requests, alleen data ophalen
        
        $stmt = $pdo->prepare("SELECT COUNT(*) as online_count FROM visitors WHERE last_seen >= DATE_SUB(NOW(), INTERVAL ? SECOND)");
        $stmt->execute([$onlineTimeout]);
        $onlineCount = $stmt->fetch(PDO::FETCH_ASSOC)['online_count'];
        
        $stmt = $pdo->prepare("SELECT COUNT(DISTINCT ip_address) as total_visits FROM visitors");
        $stmt->execute();
        $totalVisits = $stmt->fetch(PDO::FETCH_ASSOC)['total_visits'];
        
        echo json_encode([
            'online_visitors' => (int)$onlineCount,
            'total_visits' => (int)$totalVisits
        ]);
        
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