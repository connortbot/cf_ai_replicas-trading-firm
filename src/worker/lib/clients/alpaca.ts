export class AlpacaClient {
  private apiKey: string;
  private apiSecret: string;
  private baseUrl: string;
  private dataUrl: string;

  constructor(apiKey: string, apiSecret: string, paper = true) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = paper
      ? "https://paper-api.alpaca.markets"
      : "https://api.alpaca.markets";
    this.dataUrl = "https://data.alpaca.markets";
  }

  private getHeaders() {
    return {
      "APCA-API-KEY-ID": this.apiKey,
      "APCA-API-SECRET-KEY": this.apiSecret,
      "Content-Type": "application/json"
    };
  }

  private async makeRequest(endpoint: string, method = "GET", body?: any) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      throw new Error(`Alpaca API error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  private async makeDataRequest(endpoint: string, method = "GET") {
    const response = await fetch(`${this.dataUrl}${endpoint}`, {
      method,
      headers: this.getHeaders()
    });

    if (!response.ok) {
      throw new Error(`Alpaca Data API error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async getAccount(): Promise<any> {
    return await this.makeRequest("/v2/account");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async getPositions(): Promise<any[]> {
    return await this.makeRequest("/v2/positions") as any[];
  }

  async getSnapshot(symbol: string) {
    return await this.makeDataRequest(`/v2/stocks/${symbol}/snapshot`);
  }

  async createOrder(orderData: {
    symbol: string;
    qty: number;
    side: "buy" | "sell";
    type: "market" | "limit";
    time_in_force: "day" | "gtc";
  }) {
    return await this.makeRequest("/v2/orders", "POST", orderData);
  }
}