import { BaseAdapter } from '../adapters/BaseAdapter';
import { AdapterConfig, UnifiedRequest, UnifiedResponse } from '../types';
import { InterceptorManager } from './InterceptorManager';

export class AdapterManager {
    private adapters: Map<string, BaseAdapter> = new Map();
    private adapterTypes: Map<string, any> = new Map();
    private interceptorManager: InterceptorManager;

    constructor() {
        this.interceptorManager = new InterceptorManager();
    }

    getInterceptorManager(): InterceptorManager {
        return this.interceptorManager;
    }

    registerInterceptor(interceptor: any): void {
        this.interceptorManager.register(interceptor);
    }

    async routeRequest(request: UnifiedRequest): Promise<UnifiedResponse> {
        const { adapter: specifiedAdapter, action } = request;
        const context = this.createInterceptorContext(request, specifiedAdapter);

        try {
            const beforeResult = await this.interceptorManager.executeBefore(context);
            if (beforeResult?.handled) {
                return beforeResult.response || this.createErrorResponse('Request was intercepted', 1200, request.echo);
            }

            const targetAdapter = await this.findTargetAdapter(specifiedAdapter, action);
            if (!targetAdapter) {
                return this.createErrorResponse(
                    specifiedAdapter
                        ? `Adapter ${specifiedAdapter} not found or doesn't support ${action}`
                        : `No adapter found that supports action: ${action}`,
                    1404,
                    request.echo
                );
            }

            const adapterResponse = await targetAdapter.handleRequest(context.request);
            const finalResponse = await this.interceptorManager.executeAfter(context, adapterResponse);

            return finalResponse;

        } catch (error: any) {
            const errorResult = await this.interceptorManager.executeError(context, error);
            if (errorResult?.handled && errorResult.response) {
                return errorResult.response;
            }

            console.error('Request processing error:', error);
            return this.createErrorResponse('Internal server error', 1500, request.echo);
        }
    }

    private createInterceptorContext(request: UnifiedRequest, adapterName?: string): any {
        return {
            request: { ...request },
            adapter: adapterName || 'auto',
            action: request.action,
            params: request.params || {},
            timestamp: Date.now()
        };
    }

    private async findTargetAdapter(specifiedAdapter: string | undefined, action: string): Promise<BaseAdapter | null> {
        if (specifiedAdapter) {
            const adapter = this.getAdapter(specifiedAdapter);
            return adapter && adapter.isConnected && adapter.supportsAction(action) ? adapter : null;
        }

        const suitableAdapters = this.findAdaptersByAction(action);
        if (suitableAdapters.length === 0) return null;

        return suitableAdapters.reduce((best, current) =>
            (current.config.weight || 0) > (best.config.weight || 0) ? current : best
        );
    }

    private createErrorResponse(message: string, retcode: number, echo?: string): UnifiedResponse {
        return {
            status: 'failed',
            retcode,
            message,
            echo,
            timestamp: Date.now()
        };
    }

    registerAdapterType(type: string, constructor: any): void {
        this.adapterTypes.set(type, constructor);
    }

    async loadAdapter(config: AdapterConfig): Promise<BaseAdapter> {
        const { name, type } = config;

        if (this.adapters.has(name)) {
            throw new Error(`Adapter ${name} already exists`);
        }

        const AdapterConstructor = this.adapterTypes.get(type);
        if (!AdapterConstructor) {
            throw new Error(`Unknown adapter type: ${type}`);
        }

        const adapter = new AdapterConstructor(config);
        await adapter.initialize();
        await adapter.connect();

        this.adapters.set(name, adapter);
        return adapter;
    }

    async unloadAdapter(name: string): Promise<void> {
        const adapter = this.adapters.get(name);
        if (adapter) {
            await adapter.disconnect();
            await adapter.destroy();
            this.adapters.delete(name);
        }
    }

    getAdapter(name: string): BaseAdapter | undefined {
        return this.adapters.get(name);
    }

    getAllAdapters(): BaseAdapter[] {
        return Array.from(this.adapters.values());
    }

    findAdaptersByAction(action: string): BaseAdapter[] {
        return this.getAllAdapters().filter(adapter =>
            adapter.isConnected && adapter.supportsAction(action)
        );
    }

    getPlatformStatus(): any {
        const adapters = this.getAllAdapters();

        return {
            online: adapters.some(adapter => adapter.isConnected),
            adapters: adapters.map(adapter => ({
                name: adapter.name,
                type: adapter.type,
                connected: adapter.isConnected,
                capabilities: adapter.getCapabilities()
            })),
            interceptors: this.interceptorManager.getInterceptors().map(i => ({
                name: i.name,
                priority: i.priority
            })),
            timestamp: Date.now()
        };
    }
}