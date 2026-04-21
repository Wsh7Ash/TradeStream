const ws = new WebSocket(`ws://${location.host}`);
const stocks = new Map();
const priceHistory = new Map();
let subscribedAll = false;
let selectedSymbol = null;

const canvas = document.getElementById('chart');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

ws.onopen = () => {
  document.getElementById('status').textContent = 'Connected';
  document.getElementById('status').classList.add('connected');
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  
  switch (msg.type) {
    case 'init':
      msg.stocks.forEach(symbol => {
        stocks.set(symbol, { subscribed: false });
        priceHistory.set(symbol, []);
        createStockCard(symbol);
      });
      break;
      
    case 'snapshot':
    case 'tick':
      const updates = msg.updates || [msg.data];
      updates.forEach(update => {
        const stock = stocks.get(update.symbol);
        if (stock) {
          stock.price = update.price;
          stock.change = update.change;
          stock.volume = update.volume;
          updateStockCard(update.symbol);
          
          if (stock.subscribed) {
            const history = priceHistory.get(update.symbol);
            history.push(update.price);
            if (history.length > 100) history.shift();
          }
        }
      });
      if (selectedSymbol) {
        drawChart(selectedSymbol);
      }
      break;
  }
};

function createStockCard(symbol) {
  const div = document.createElement('div');
  div.className = 'stock-card';
  div.id = `stock-${symbol}`;
  div.onclick = () => selectStock(symbol);
  div.innerHTML = `
    <div class="stock-symbol">${symbol}</div>
    <div class="stock-price">--</div>
    <div class="stock-change">--</div>
    <div class="stock-volume">Vol: --</div>
  `;
  document.getElementById('stocks').appendChild(div);
}

function updateStockCard(symbol) {
  const stock = stocks.get(symbol);
  const card = document.getElementById(`stock-${symbol}`);
  if (!card || !stock.price) return;
  
  const changeClass = stock.change >= 0 ? 'up' : 'down';
  const changeSign = stock.change >= 0 ? '+' : '';
  
  card.querySelector('.stock-price').textContent = `$${stock.price.toFixed(2)}`;
  card.querySelector('.stock-change').textContent = `${changeSign}${stock.change.toFixed(2)}%`;
  card.querySelector('.stock-change').className = `stock-change ${changeClass}`;
  card.querySelector('.stock-volume').textContent = `Vol: ${(stock.volume || 0).toLocaleString()}`;
}

function selectStock(symbol) {
  selectedSymbol = symbol;
  document.querySelectorAll('.stock-card').forEach(c => c.classList.remove('active'));
  document.getElementById(`stock-${symbol}`).classList.add('active');
  drawChart(symbol);
}

function toggleSubscription(symbol) {
  const stock = stocks.get(symbol);
  stock.subscribed = !stock.subscribed;
  
  ws.send(JSON.stringify({
    type: stock.subscribed ? 'subscribe' : 'unsubscribe',
    symbol
  }));
  
  document.getElementById(`stock-${symbol}`).classList.toggle('active', stock.subscribed);
}

function toggleAll() {
  subscribedAll = !subscribedAll;
  const btn = document.querySelector('button');
  btn.textContent = subscribedAll ? 'Unsubscribe All' : 'Subscribe All';
  btn.classList.toggle('subscribed', subscribedAll);
  
  if (subscribedAll) {
    ws.send(JSON.stringify({ type: 'subscribeAll' }));
    stocks.forEach((stock, symbol) => {
      stock.subscribed = true;
      document.getElementById(`stock-${symbol}`).classList.add('active');
    });
  } else {
    stocks.forEach((stock, symbol) => {
      stock.subscribed = false;
      ws.send(JSON.stringify({ type: 'unsubscribe', symbol }));
      document.getElementById(`stock-${symbol}`).classList.remove('active');
    });
  }
}

function drawChart(symbol) {
  const history = priceHistory.get(symbol);
  if (history.length < 2) return;
  
  const w = canvas.width;
  const h = canvas.height;
  const padding = 40;
  
  ctx.clearRect(0, 0, w, h);
  
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;
  
  // Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = padding + (h - 2 * padding) * i / 5;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(w - padding, y);
    ctx.stroke();
  }
  
  // Line
  ctx.strokeStyle = '#00e676';
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  history.forEach((price, i) => {
    const x = padding + (w - 2 * padding) * i / (history.length - 1);
    const y = h - padding - (h - 2 * padding) * (price - min) / range;
    
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  
  ctx.stroke();
  
  // Labels
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`$${max.toFixed(2)}`, 10, padding);
  ctx.fillText(`$${min.toFixed(2)}`, 10, h - padding);
  ctx.textAlign = 'center';
  ctx.fillText(symbol, w / 2, 20);
  
  // Area fill
  ctx.fillStyle = 'rgba(0, 230, 118, 0.1)';
  ctx.lineTo(w - padding, h - padding);
  ctx.lineTo(padding, h - padding);
  ctx.closePath();
  ctx.fill();
}
