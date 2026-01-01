# Tetris 2025 - Highscore Database Setup

## Vereisten
- PHP 7.4 of hoger
- MySQL 5.7 of hoger (of MariaDB)
- Web server (Apache/Nginx) of PHP built-in server

## Database Setup

### 1. Database aanmaken
Login in MySQL en voer uit:
```sql
CREATE DATABASE tetris_game CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tetris_game;
```

### 2. Database gebruiker (optioneel maar aanbevolen)
```sql
CREATE USER 'tetris_user'@'localhost' IDENTIFIED BY 'jouw_wachtwoord_hier';
GRANT ALL PRIVILEGES ON tetris_game.* TO 'tetris_user'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Database configuratie
Pas `database.php` aan met je eigen instellingen:
```php
$host = 'localhost';
$dbname = 'tetris_game';
$username = 'tetris_user';  // Of 'root'
$password = 'jouw_wachtwoord_hier';  // Je MySQL wachtwoord
```

### 4. Automatische tabel creatie
De `highscores` tabel wordt automatisch aangemaakt bij de eerste request naar `highscores.php`.

## Lokale Development Setup

### Optie 1: PHP Built-in Server
```bash
cd /Users/matthijs/Coding/teris
php -S localhost:8000
```

### Optie 2: XAMPP/MAMP
1. Start XAMPP/MAMP
2. Plaats bestanden in `htdocs/tetris/`
3. Ga naar `http://localhost/tetris/`

## Productie Setup

### Upload naar webhosting:
1. Upload alle bestanden via FTP
2. Maak database aan via cPanel/hosting panel
3. Pas database instellingen aan in `database.php`
4. Test de functionaliteit

## Bestandsstructuur
```
tetris/
├── index.html
├── style.css
├── tetris.js
├── database.php          # Database connectie
├── highscores.php        # Highscore API
├── visitor-tracker.php   # Visitor tracking
├── visitor_data.json     # Visitor data (auto-created)
└── README-Highscores.md  # Deze file
```

## API Endpoints

### GET /highscores.php
Haalt top 5 highscores op
```json
{
  "success": true,
  "highscores": [
    {
      "player_name": "Matthijs",
      "score": 15000,
      "lines_cleared": 50,
      "date_achieved": "2025-11-01 14:30:00"
    }
  ]
}
```

### POST /highscores.php
Voegt nieuwe highscore toe
```json
{
  "player_name": "Speler",
  "score": 12000,
  "lines": 40
}
```

## Security Features
- Input validatie en sanitization
- SQL injection preventie via prepared statements
- XSS preventie via output encoding
- Maximum naam lengte (8 tekens)
- IP address logging voor misbruik detectie

## Troubleshooting

### "Database connection failed"
- Controleer MySQL server status
- Verificeer database credentials in `database.php`
- Controleer of database exists

### "Permission denied"
- Zorg dat webserver write permissions heeft voor directory
- Controleer MySQL user privileges

### Frontend werkt niet
- Controleer browser console voor JavaScript errors
- Verify API endpoints are reachable
- Test met browser developer tools Network tab

## Performance Tips
- Database heeft index op score kolom voor snelle queries
- Oude highscores (buiten top 10) worden automatisch verwijderd
- Gebruik caching headers voor productie