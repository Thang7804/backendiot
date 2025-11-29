const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

class AIService {
  constructor() {
    this.baseURL = AI_SERVICE_URL;
  }

  // Check AI service health
  async checkHealth() {
    try {
      const response = await axios.get(`${this.baseURL}/health`, {
        timeout: 5000
      });
      return response.data;
    } catch (error) {
      console.error('AI Service health check failed:', error.message);
      return { status: 'unavailable', error: error.message };
    }
  }

  // Classify water quality
  async classifyWaterQuality(ph, turbidity, temperature) {
    try {
      const response = await axios.post(
        `${this.baseURL}/predict`,
        {
          ph,
          turbidity,
          temperature
        },
        {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        return response.data;
      } else {
        throw new Error('AI prediction failed');
      }

    } catch (error) {
      if (error.response) {
        throw new Error(`AI Service error: ${error.response.data.detail || error.message}`);
      } else if (error.request) {
        throw new Error('Cannot connect to AI Service. Please check if it is running.');
      } else {
        throw new Error(`AI Service error: ${error.message}`);
      }
    }
  }

  // Batch predict
  async batchPredict(dataList) {
    try {
      const response = await axios.post(
        `${this.baseURL}/batch-predict`,
        dataList,
        {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;

    } catch (error) {
      throw new Error(`Batch prediction error: ${error.message}`);
    }
  }
}

module.exports = new AIService();
