# Tetris 2025 - Visitor Tracker Setup

## Hoe de visitor tracker te gebruiken:

### Optie 1: Lokale PHP Server (Aanbevolen)
1. Open Terminal in de projectmap
2. Start een lokale PHP server:
   ```bash
   php -S localhost:8000
   ```
3. Open je browser en ga naar: `http://localhost:8000`
4. De visitor counter werkt nu!

### Optie 2: Web Server met PHP ondersteuning
1. Upload alle bestanden naar je webserver
2. Zorg dat PHP ingeschakeld is
3. De visitor tracker werkt automatisch

### Wat doet de visitor tracker:

🟢 **Online bezoekers**: Toont hoeveel mensen de laatste 5 minuten actief waren
📊 **Totaal bezoekers**: Toont het totaal aantal unieke IP-adressen die de site hebben bezocht

### Technische details:
- Gebruikt IP-adressen voor tracking (privacy-vriendelijk)
- Geen cookies of persoonlijke data
- Data wordt opgeslagen in MySQL database (`visitors` tabel)
- Automatische cleanup van oude bezoekers
- Updates elke 30 seconden
- Deelt database met highscore systeem

### Als je geen PHP server hebt:
- De game werkt nog steeds perfect!
- Er worden fallback waarden getoond (1 online, 1 bezoeker)
- Geen foutmeldingen voor de gebruiker

### Bestand overzicht:
- `visitor-tracker.php` - Backend API voor visitor tracking
- `visitor_data.json` - Data opslag (wordt automatisch aangemaakt)
- HTML/CSS/JS - Frontend met visitor counter display