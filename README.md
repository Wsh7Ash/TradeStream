# TradeStream

Real-time stock and cryptocurrency price ticker with live charts.

## Features

- **Live price updates** - Real-time simulated market data
- **Multi-asset support** - BTC, ETH, AAPL, GOOGL, TSLA, NVDA
- **Interactive charts** - Canvas-based price visualization
- **Selective subscription** - Choose which assets to track
- **Price change indicators** - Visual up/down indicators

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or run with auto-reload for development
npm run dev
```

Then open `http://localhost:3003` in your browser.

## How to Use

1. Click "Subscribe All" or click individual stocks
2. Watch real-time price updates
3. Click a stock to see its price chart
4. Prices update every second with simulated market data

## Architecture

- **Server**: Node.js + WebSocket with simulated market engine
- **Client**: Canvas charts and responsive grid layout
- **Data**: Simulated price movements based on volatility

## WebSocket Messages

| Type | Description |
|------|-------------|
| `subscribe/subscribeAll` | Start receiving updates |
| `unsubscribe` | Stop receiving updates |
| `tick` | Price update broadcast |
| `snapshot` | Initial price data |

## License

MIT
