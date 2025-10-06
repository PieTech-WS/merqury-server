import express from 'express';
import cors from 'cors';
import { LightMessagePlatform } from './core/Platform';
import { createApiRoutes } from './api/routes';
import { AdapterConfig } from './types';
import { VoiceInterceptor } from './interceptors/VoiceInterceptor';

const defaultConfig: AdapterConfig[] = [
    {
        name: 'http-internal',
        type: 'http',
        enabled: true,
        weight: 1
    },
    {
        name: 'onebot-main',
        type: 'onebot',
        enabled: process.env.ONEBOT_ENABLED === 'true',
        httpEndpoint: process.env.ONEBOT_ENDPOINT || 'http://localhost:5700',
        accessToken: process.env.ONEBOT_ACCESS_TOKEN,
        weight: 10
    }
];

class Application {
    private platform: LightMessagePlatform;
    private app: express.Application;
    private port: number;

    constructor(port: number = 3000) {
        this.port = port;
        this.platform = new LightMessagePlatform();
        this.app = express();

        this.setupMiddleware();
        this.setupInterceptors();
        this.setupRoutes();
    }

    private setupMiddleware(): void {
        this.app.use(cors());
        this.app.use(express.json({ limit: '10mb' }));
        this.app.use(express.urlencoded({ extended: true }));
    }

    private setupInterceptors(): void {
        const adapterManager = this.platform.getAdapterManager();
        adapterManager.registerInterceptor(new VoiceInterceptor());
    }

    private setupRoutes(): void {
        const apiRoutes = createApiRoutes(this.platform.getAdapterManager());
        this.app.use(apiRoutes);
    }

    async start(): Promise<void> {
        try {
            await this.platform.initialize(defaultConfig);

            this.app.listen(this.port, () => {
                console.log(`🚀 Light Message Platform running on port ${this.port}`);
                console.log(`📡 API endpoint: http://localhost:${this.port}/api`);
                console.log(`📁 Upload endpoint: http://localhost:${this.port}/upload/:type`);
                console.log(`🔍 Status page: http://localhost:${this.port}/status`);
                console.log(`❤️  Health check: http://localhost:${this.port}/health`);
            });

        } catch (error: any) {
            console.error('Failed to start platform:', error);
            process.exit(1);
        }
    }

    async shutdown(): Promise<void> {
        await this.platform.shutdown();
        console.log('Platform shutdown completed');
    }
}

const PORT = parseInt(process.env.PORT || '3000');
const app = new Application(PORT);
app.start();

process.on('SIGINT', async () => {
    console.log('Shutting down...');
    await app.shutdown();
    process.exit(0);
});

export { Application };