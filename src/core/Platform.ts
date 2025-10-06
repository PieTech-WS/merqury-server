import { AdapterManager } from './AdapterManager';
import { AdapterConfig } from '../types';

export class LightMessagePlatform {
    private adapterManager: AdapterManager;
    private isInitialized: boolean = false;

    constructor() {
        this.adapterManager = new AdapterManager();
        this.registerBuiltinAdapters();
    }

    private registerBuiltinAdapters(): void {
        const { OneBotAdapter } = require('../adapters/onebot/OneBotAdapter');
        this.adapterManager.registerAdapterType('onebot', OneBotAdapter);

        const { HttpAdapter } = require('../adapters/builtin/HttpAdapter');
        this.adapterManager.registerAdapterType('http', HttpAdapter);
    }

    registerAdapterType(type: string, constructor: any): void {
        this.adapterManager.registerAdapterType(type, constructor);
    }

    async initialize(adapterConfigs: AdapterConfig[] = []): Promise<void> {
        if (this.isInitialized) {
            return;
        }

        for (const config of adapterConfigs) {
            if (config.enabled) {
                try {
                    await this.adapterManager.loadAdapter(config);
                    console.log(`Adapter ${config.name} loaded successfully`);
                } catch (error: any) {
                    console.error(`Failed to load adapter ${config.name}:`, error.message);
                }
            }
        }

        this.isInitialized = true;
    }

    getAdapterManager(): AdapterManager {
        return this.adapterManager;
    }

    async shutdown(): Promise<void> {
        const adapters = this.adapterManager.getAllAdapters();
        for (const adapter of adapters) {
            await this.adapterManager.unloadAdapter(adapter.name);
        }
        this.isInitialized = false;
    }
}