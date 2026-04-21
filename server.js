const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
  const filePath = req.url === '/' ? '/index.html' : req.url;
  const fullPath = path.join(__dirname, 'public', filePath);
  
  try {
    const content = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath);
    const contentType = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css'
    }[ext] || 'text/plain';
    
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch (err) {
    res.writeHead(404);
    res.end('Not found');
  }
});

const wss = new WebSocket.Server({ server });

const stocks = {
  'BTC-USD': { price: 45000, change: 0, vol: 0 },
  'ETH-USD': { price: 2800, change: 0, vol: 0 },
  'AAPL': { price: 185.50, change: 0, vol: 0 },
  'GOOGL': { price: 142.30, change: 0, vol: 0 },
  'TSLA': { price: 245.80, change: 0, vol: 0 },
  'NVDA': { price: 495.20, change: 0, vol: 0 }
};

const clients = new Set();
const subscriptions = new Map();

function simulatePrice(symbol, data) {
  const volatility = symbol.includes('BTC') || symbol.includes('ETH') ? 0.02 : 0.005;
  const change = (Math.random() - 0.5) * volatility;
  data.price = Math.max(0.01, data.price * (1 + change));
  data.change = change * 100;
  data.vol += Math.floor(Math.random() * 1000);
  return { symbol, price: data.price, change: data.change, volume: data.vol, timestamp: Date.now() };
}

wss.on('connection', (ws) => {
  clients.add(ws);
  subscriptions.set(ws, new Set());
  
  ws.send(JSON.stringify({
    type: 'init',
    stocks: Object.keys(stocks)
  }));

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      
      switch (msg.type) {
        case 'subscribe':
          if (stocks[msg.symbol]) {
            subscriptions.get(ws).add(msg.symbol);
            ws.send(JSON.stringify({
              type: 'snapshot',
              symbol: msg.symbol,
              data: { ...stocks[msg.symbol], symbol: msg.symbol, timestamp: Date.now() }
            }));
          }
          break;
          
        case 'unsubscribe':
          subscriptions.get(ws).delete(msg.symbol);
          break;
          
        case 'subscribeAll':
          Object.keys(stocks).forEach(s => subscriptions.get(ws).add(s));
          break;
      }
    } catch (err) {
      console.error('Error:', err);
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    subscriptions.delete(ws);
  });
});

setInterval(() => {
  const updates = [];
  Object.entries(stocks).forEach(([symbol, data]) => {
    updates.push(simulatePrice(symbol, data));
  });
  
  clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      const subs = subscriptions.get(ws);
      const relevant = updates.filter(u => subs && subs.has(u.symbol));
      if (relevant.length > 0) {
        ws.send(JSON.stringify({ type: 'tick', updates: relevant }));
      }
    }
  });
}, 1000);

const PORT = process.env.PORT || 3003;
server.listen(PORT, () => {
  console.log(`TradeStream running on http://localhost:${PORT}`);
});
