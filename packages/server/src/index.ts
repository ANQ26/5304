import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { createLogger } from './utils/logger';
import { ContextEngine } from './engine/context-engine';
import { SensorDataManager } from './sensors/sensor-manager';

const logger = createLogger('main');

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());

const sensorManager = new SensorDataManager();
const contextEngine = new ContextEngine(sensorManager);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.get('/api/context/current', async (_req, res) => {
  try {
    const currentState = contextEngine.getCurrentState();
    res.json(currentState);
  } catch (error) {
    logger.error('Failed to get current context', error);
    res.status(500).json({ error: 'Failed to get current context' });
  }
});

app.get('/api/context/history', async (_req, res) => {
  try {
    const history = contextEngine.getHistory();
    res.json(history);
  } catch (error) {
    logger.error('Failed to get context history', error);
    res.status(500).json({ error: 'Failed to get context history' });
  }
});

app.post('/api/sensors/data', async (req, res) => {
  try {
    const { deviceId, samples } = req.body;
    
    if (!deviceId || !samples || !Array.isArray(samples)) {
      return res.status(400).json({ error: 'Invalid sensor data format' });
    }

    for (const sample of samples) {
      await sensorManager.ingestSensorData({
        ...sample,
        deviceId,
        id: sample.id || `sensor-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      });
    }

    const newContext = await contextEngine.updateContext();
    
    res.json({ 
      success: true, 
      received: samples.length,
      contextState: newContext
    });
  } catch (error) {
    logger.error('Failed to process sensor data', error);
    res.status(500).json({ error: 'Failed to process sensor data' });
  }
});

app.listen(PORT, () => {
  logger.info(`Smart Context OS Server running on port ${PORT}`);
  logger.info('Context-aware system initialized');
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});
