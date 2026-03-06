
const ydkUpload = document.getElementById('ydk-upload');
const csvUpload = document.getElementById('csv-upload');
const totalPointsEl = document.getElementById('total-points');
const deckListEl = document.getElementById('deck-list');

let ydkFileContent = null;
let csvFileContent = null;

ydkUpload.addEventListener('change', (event) => {
    const reader = new FileReader();
    reader.onload = (e) => {
        ydkFileContent = e.target.result;
        if (csvFileContent) {
            processFiles();
        }
    };
    reader.readAsText(event.target.files[0]);
});

csvUpload.addEventListener('change', (event) => {
    const reader = new FileReader();
    reader.onload = (e) => {
        csvFileContent = e.target.result;
        if (ydkFileContent) {
            processFiles();
        }
    };
    reader.readAsText(event.target.files[0]);
});

async function processFiles() {
    deckListEl.innerHTML = 'Processing...';
    const cardIdCounts = parseYdk(ydkFileContent);
    const pointsMap = parseCsv(csvFileContent);
    
    const uniqueCardIds = [...cardIdCounts.keys()];
    const cardData = await getCardData(uniqueCardIds);

    let totalPoints = 0;
    const deck = cardData.map(card => {
        const count = cardIdCounts.get(String(card.id));
        const points = pointsMap[card.name.toLowerCase()] || 0;
        totalPoints += points * count;
        return { name: card.name, points: points, count: count };
    });

    deck.sort((a, b) => b.points - a.points);

    totalPointsEl.innerHTML = `Total Points: ${totalPoints}`;
    deckListEl.innerHTML = '';
    deck.forEach(card => {
        const cardEl = document.createElement('div');
        cardEl.className = 'card-item';
        cardEl.innerHTML = `
            <span class="card-name">${card.name} x${card.count}</span>
            <span class="card-points">${card.points}</span>
        `;
        deckListEl.appendChild(cardEl);
    });
}

function parseYdk(content) {
    const cardCounts = new Map();
    const cardIds = content.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0 && !line.startsWith('#') && !line.startsWith('!'))
        .map(line => line.split(' ')[0]);
    
    for (const id of cardIds) {
        if(id) {
            cardCounts.set(id, (cardCounts.get(id) || 0) + 1);
        }
    }
    return cardCounts;
}

function parseCsv(content) {
    const pointsMap = {};
    const rows = content.split('\n').slice(1); // skip header
    rows.forEach(row => {
        const [name, points] = row.split(',');
        if (name && points) {
            pointsMap[name.trim().toLowerCase()] = parseInt(points.trim(), 10);
        }
    });
    return pointsMap;
}

async function getCardData(cardIds) {
    const cardData = [];
    // The API can handle multiple ids at once, separated by commas
    const idsStr = cardIds.join(',');
    try {
        const response = await fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${idsStr}`);
        const data = await response.json();
        if (data.data) {
            return data.data;
        }
    } catch (error) {
        console.error('Error fetching card data:', error);
        deckListEl.innerHTML = 'Error fetching card data. Please check the console.';
    }
    return [];
}
